package com.sanaaty.sanaaty_back_end.users.search;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.data.jpa.domain.Specification;

import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanOfferedService;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanServiceArea;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.SetJoin;
import jakarta.persistence.criteria.Subquery;

public final class ArtisanSearchSpecification {

    private ArtisanSearchSpecification() {
    }

    public static Specification<Artisan> matching(
            UUID tradeId,
            UUID specialtyId,
            String keyword,
            String city) {
        return (root, query, criteriaBuilder) -> {
            List<Predicate> filters = new ArrayList<>();
            filters.add(criteriaBuilder.equal(root.get("status"), UserStatus.ACTIVE));

            Join<Artisan, Trade> trade = null;
            if (tradeId != null || keyword != null) {
                trade = root.join("trade", tradeId == null ? JoinType.LEFT : JoinType.INNER);
            }

            if (tradeId != null) {
                filters.add(criteriaBuilder.equal(trade.get("id"), tradeId));
                filters.add(criteriaBuilder.isTrue(trade.get("active")));
            }
            if (specialtyId != null) {
                filters.add(hasSpecialty(root, query, criteriaBuilder, specialtyId, null));
            }
            if (city != null) {
                filters.add(hasCity(root, query, criteriaBuilder, city));
            }

            if (keyword != null) {
                KeywordMatches matches = keywordMatches(root, query, criteriaBuilder, trade, keyword);
                filters.add(criteriaBuilder.or(
                        matches.nameContains(),
                        matches.profileDescription(),
                        matches.tradeName(),
                        matches.specialtyName(),
                        matches.serviceName(),
                        matches.serviceDescription()));
                if (!Long.class.equals(query.getResultType()) && !long.class.equals(query.getResultType())) {
                    Expression<Integer> relevance = criteriaBuilder.<Integer>selectCase()
                            .when(matches.exactName(), 0)
                            .when(matches.namePrefix(), 1)
                            .when(criteriaBuilder.or(
                                    matches.nameContains(),
                                    matches.tradeName(),
                                    matches.specialtyName(),
                                    matches.serviceName()), 2)
                            .otherwise(3);
                    query.orderBy(
                            criteriaBuilder.asc(relevance),
                            criteriaBuilder.asc(criteriaBuilder.lower(root.get("lastName"))),
                            criteriaBuilder.asc(criteriaBuilder.lower(root.get("firstName"))),
                            criteriaBuilder.asc(root.get("id")));
                }
            } else if (!Long.class.equals(query.getResultType()) && !long.class.equals(query.getResultType())) {
                query.orderBy(
                        criteriaBuilder.asc(criteriaBuilder.lower(root.get("lastName"))),
                        criteriaBuilder.asc(criteriaBuilder.lower(root.get("firstName"))),
                        criteriaBuilder.asc(root.get("id")));
            }

            return criteriaBuilder.and(filters.toArray(Predicate[]::new));
        };
    }

    private static KeywordMatches keywordMatches(
            Root<Artisan> artisan,
            CriteriaQuery<?> query,
            CriteriaBuilder criteriaBuilder,
            Join<Artisan, Trade> trade,
            String keyword) {
        String normalizedKeyword = keyword.toLowerCase(Locale.ROOT);
        String containsPattern = likePattern(normalizedKeyword);
        String prefixPattern = startsWithPattern(normalizedKeyword);
        Expression<String> firstName = criteriaBuilder.lower(artisan.get("firstName"));
        Expression<String> lastName = criteriaBuilder.lower(artisan.get("lastName"));
        Expression<String> fullName = criteriaBuilder.concat(
                criteriaBuilder.concat(firstName, " "),
                lastName);
        Predicate nameContains = criteriaBuilder.or(
                criteriaBuilder.like(firstName, containsPattern, '\\'),
                criteriaBuilder.like(lastName, containsPattern, '\\'),
                criteriaBuilder.like(fullName, containsPattern, '\\'));
        Predicate exactName = criteriaBuilder.or(
                criteriaBuilder.equal(firstName, normalizedKeyword),
                criteriaBuilder.equal(lastName, normalizedKeyword),
                criteriaBuilder.equal(fullName, normalizedKeyword));
        Predicate namePrefix = criteriaBuilder.or(
                criteriaBuilder.like(firstName, prefixPattern, '\\'),
                criteriaBuilder.like(lastName, prefixPattern, '\\'),
                criteriaBuilder.like(fullName, prefixPattern, '\\'));

        Predicate profileDescription = criteriaBuilder.like(
                criteriaBuilder.lower(artisan.get("description")), containsPattern, '\\');
        Predicate tradeName = trade == null
                ? criteriaBuilder.disjunction()
                : criteriaBuilder.and(
                        criteriaBuilder.isTrue(trade.get("active")),
                        criteriaBuilder.like(
                                criteriaBuilder.lower(trade.get("name")), containsPattern, '\\'));
        Predicate specialtyName = hasSpecialty(artisan, query, criteriaBuilder, null, containsPattern);
        Predicate serviceName = hasService(artisan, query, criteriaBuilder, containsPattern, true);
        Predicate serviceDescription = hasService(artisan, query, criteriaBuilder, containsPattern, false);

        return new KeywordMatches(
                nameContains,
                exactName,
                namePrefix,
                profileDescription,
                tradeName,
                specialtyName,
                serviceName,
                serviceDescription);
    }

    private static Predicate hasSpecialty(
            Root<Artisan> artisan,
            CriteriaQuery<?> query,
            CriteriaBuilder criteriaBuilder,
            UUID specialtyId,
            String specialtyPattern) {
        Subquery<Integer> subquery = query.subquery(Integer.class);
        Root<Artisan> matchingArtisan = subquery.from(Artisan.class);
        SetJoin<Artisan, Specialty> specialty = matchingArtisan.joinSet("specialties");
        Join<Specialty, Trade> specialtyTrade = specialty.join("trade");
        List<Predicate> conditions = new ArrayList<>();
        conditions.add(criteriaBuilder.equal(matchingArtisan.get("id"), artisan.get("id")));
        conditions.add(criteriaBuilder.equal(
                specialtyTrade.get("id"),
                artisan.get("trade").get("id")));
        conditions.add(criteriaBuilder.isTrue(specialty.get("active")));
        conditions.add(criteriaBuilder.isTrue(specialtyTrade.get("active")));
        if (specialtyId != null) {
            conditions.add(criteriaBuilder.equal(specialty.get("id"), specialtyId));
        }
        if (specialtyPattern != null) {
            conditions.add(criteriaBuilder.like(
                    criteriaBuilder.lower(specialty.get("name")), specialtyPattern, '\\'));
        }
        subquery.select(criteriaBuilder.literal(1)).where(conditions.toArray(Predicate[]::new));
        return criteriaBuilder.exists(subquery);
    }

    private static Predicate hasService(
            Root<Artisan> artisan,
            CriteriaQuery<?> query,
            CriteriaBuilder criteriaBuilder,
            String pattern,
            boolean matchName) {
        Subquery<Integer> subquery = query.subquery(Integer.class);
        Root<ArtisanOfferedService> service = subquery.from(ArtisanOfferedService.class);
        Expression<String> field = criteriaBuilder.lower(service.get(matchName ? "name" : "description"));
        subquery.select(criteriaBuilder.literal(1))
                .where(
                        criteriaBuilder.equal(service.get("artisan").get("id"), artisan.get("id")),
                        criteriaBuilder.like(field, pattern, '\\'));
        return criteriaBuilder.exists(subquery);
    }

    private static Predicate hasCity(
            Root<Artisan> artisan,
            CriteriaQuery<?> query,
            CriteriaBuilder criteriaBuilder,
            String city) {
        Subquery<Integer> subquery = query.subquery(Integer.class);
        Root<ArtisanServiceArea> serviceArea = subquery.from(ArtisanServiceArea.class);
        subquery.select(criteriaBuilder.literal(1))
                .where(
                        criteriaBuilder.equal(serviceArea.get("artisan").get("id"), artisan.get("id")),
                        criteriaBuilder.like(
                                criteriaBuilder.lower(serviceArea.get("city")),
                                likePattern(city.toLowerCase(Locale.ROOT)),
                                '\\'));
        return criteriaBuilder.exists(subquery);
    }

    private static String likePattern(String value) {
        return "%" + escapeLikeValue(value) + "%";
    }

    private static String startsWithPattern(String value) {
        return escapeLikeValue(value) + "%";
    }

    private static String escapeLikeValue(String value) {
        return value
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }

    private record KeywordMatches(
            Predicate nameContains,
            Predicate exactName,
            Predicate namePrefix,
            Predicate profileDescription,
            Predicate tradeName,
            Predicate specialtyName,
            Predicate serviceName,
            Predicate serviceDescription) {
    }
}
