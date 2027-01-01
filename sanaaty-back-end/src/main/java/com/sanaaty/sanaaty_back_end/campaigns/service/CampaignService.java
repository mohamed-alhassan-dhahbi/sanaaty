package com.sanaaty.sanaaty_back_end.campaigns.service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminPageResponse;
import com.sanaaty.sanaaty_back_end.campaigns.dto.request.CreateCampaignRequest;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.CampaignResponse;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.PublicSponsoredItemResponse;
import com.sanaaty.sanaaty_back_end.campaigns.entity.AdCampaign;
import com.sanaaty.sanaaty_back_end.campaigns.entity.AdCampaignEvent;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignEventType;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignStatus;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignTargetType;
import com.sanaaty.sanaaty_back_end.campaigns.repository.AdCampaignEventRepository;
import com.sanaaty.sanaaty_back_end.campaigns.repository.AdCampaignRepository;
import com.sanaaty.sanaaty_back_end.notifications.enums.NotificationType;
import com.sanaaty.sanaaty_back_end.notifications.service.NotificationService;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class CampaignService {

    private final AdCampaignRepository campaignRepository;
    private final AdCampaignEventRepository eventRepository;
    private final ShopRepository shopRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final NotificationService notificationService;

    public CampaignService(
            AdCampaignRepository campaignRepository,
            AdCampaignEventRepository eventRepository,
            ShopRepository shopRepository,
            ProductRepository productRepository,
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            NotificationService notificationService) {
        this.campaignRepository = campaignRepository;
        this.eventRepository = eventRepository;
        this.shopRepository = shopRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public CampaignResponse createCampaign(
            Authentication authentication,
            CreateCampaignRequest request) {
        Shop shop = findActiveOwnerShop(authentication);
        if (!request.endsAt().isAfter(request.startsAt())) {
            throw badRequest("endsAt must be after startsAt.");
        }

        Product product = null;
        if (request.targetType() == CampaignTargetType.PRODUCT) {
            if (request.productId() == null) {
                throw badRequest("productId is required when targetType is PRODUCT.");
            }
            product = productRepository.findById(request.productId())
                    .filter(candidate -> candidate.getShop() != null
                            && shop.getId().equals(candidate.getShop().getId()))
                    .orElseThrow(() -> notFound("Product not found in your shop."));
        } else if (request.productId() != null) {
            throw badRequest("productId must be omitted when targetType is SHOP.");
        }

        AdCampaign campaign = new AdCampaign();
        campaign.setShop(shop);
        campaign.setTargetType(request.targetType());
        campaign.setProduct(product);
        campaign.setTitle(request.title().trim());
        campaign.setBudgetDt(request.budgetDt());
        campaign.setStartsAt(request.startsAt());
        campaign.setEndsAt(request.endsAt());
        campaign.setStatus(CampaignStatus.DRAFT);

        AdCampaign saved = campaignRepository.saveAndFlush(campaign);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<CampaignResponse> getMyCampaigns(Authentication authentication) {
        Shop shop = findActiveOwnerShop(authentication);
        return campaignRepository.findAllByShop_IdOrderByCreatedAtDesc(shop.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CampaignResponse submitForApproval(Authentication authentication, UUID campaignId) {
        Shop shop = findActiveOwnerShop(authentication);
        AdCampaign campaign = campaignRepository.findByIdAndShop_Id(campaignId, shop.getId())
                .orElseThrow(() -> notFound("Campaign not found."));
        if (campaign.getStatus() != CampaignStatus.DRAFT) {
            throw conflict("Only draft campaigns can be submitted for approval.");
        }
        campaign.setStatus(CampaignStatus.PENDING_APPROVAL);
        AdCampaign saved = campaignRepository.saveAndFlush(campaign);
        notificationService.notifyAllAdmins(
                NotificationType.ADMIN_NEW_CAMPAIGN,
                "Nouvelle campagne à approuver",
                "La campagne « " + saved.getTitle() + " » a été soumise pour validation.",
                "CAMPAIGN",
                saved.getId());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public AdminPageResponse<CampaignResponse> listAdminCampaigns(
            CampaignStatus status, int page, int size) {
        if (page < 0) {
            throw badRequest("page must be zero or greater.");
        }
        if (size < 1 || size > 100) {
            throw badRequest("size must be between 1 and 100.");
        }
        PageRequest pageable = PageRequest.of(page, size);
        Page<AdCampaign> results = status == null
                ? campaignRepository.findAllByOrderByCreatedAtDesc(pageable)
                : campaignRepository.findAllByStatusOrderByCreatedAtDesc(status, pageable);
        return AdminPageResponse.from(results.map(this::toResponse));
    }

    @Transactional
    public CampaignResponse approveCampaign(UUID campaignId, Instant now) {
        AdCampaign campaign = campaignRepository.findById(campaignId)
                .orElseThrow(() -> notFound("Campaign not found."));
        if (campaign.getStatus() != CampaignStatus.PENDING_APPROVAL
                && campaign.getStatus() != CampaignStatus.SUSPENDED) {
            throw conflict("Only pending or suspended campaigns can be approved.");
        }
        if (!campaign.getEndsAt().isAfter(now)) {
            campaign.setStatus(CampaignStatus.ENDED);
            campaignRepository.saveAndFlush(campaign);
            throw conflict("Expired campaigns cannot be activated.");
        }

        campaign.setStatus(CampaignStatus.ACTIVE);
        AdCampaign saved = campaignRepository.saveAndFlush(campaign);
        syncProductSponsoredFlag(saved.getProduct(), now);
        return toResponse(saved);
    }

    @Transactional
    public CampaignResponse suspendCampaign(UUID campaignId, Instant now) {
        AdCampaign campaign = campaignRepository.findById(campaignId)
                .orElseThrow(() -> notFound("Campaign not found."));
        if (campaign.getStatus() != CampaignStatus.ACTIVE
                && campaign.getStatus() != CampaignStatus.PENDING_APPROVAL) {
            throw conflict("Only active or pending campaigns can be suspended.");
        }
        campaign.setStatus(CampaignStatus.SUSPENDED);
        AdCampaign saved = campaignRepository.saveAndFlush(campaign);
        syncProductSponsoredFlag(saved.getProduct(), now);
        return toResponse(saved);
    }

    @Transactional
    public CampaignResponse endCampaign(UUID campaignId, Instant now) {
        AdCampaign campaign = campaignRepository.findById(campaignId)
                .orElseThrow(() -> notFound("Campaign not found."));
        if (campaign.getStatus() == CampaignStatus.ENDED) {
            throw conflict("Campaign is already ended.");
        }
        campaign.setStatus(CampaignStatus.ENDED);
        AdCampaign saved = campaignRepository.saveAndFlush(campaign);
        syncProductSponsoredFlag(saved.getProduct(), now);
        return toResponse(saved);
    }

    @Transactional
    public int expireEndedCampaigns(Instant now) {
        List<AdCampaign> expired = campaignRepository.findExpiredActiveCampaigns(
                CampaignStatus.ACTIVE, now);
        for (AdCampaign campaign : expired) {
            campaign.setStatus(CampaignStatus.ENDED);
            campaignRepository.save(campaign);
            syncProductSponsoredFlag(campaign.getProduct(), now);
        }
        if (!expired.isEmpty()) {
            campaignRepository.flush();
        }
        return expired.size();
    }

    @Transactional(readOnly = true)
    public List<PublicSponsoredItemResponse> getActiveSponsoredItems(Instant now) {
        return campaignRepository.findEligibleActiveCampaigns(CampaignStatus.ACTIVE, now)
                .stream()
                .map(PublicSponsoredItemResponse::from)
                .toList();
    }

    @Transactional
    public void recordEvent(UUID campaignId, CampaignEventType eventType, Instant now) {
        AdCampaign campaign = campaignRepository.findById(campaignId)
                .filter(candidate -> isCurrentlyEligible(candidate, now))
                .orElseThrow(() -> notFound("Active campaign not found."));

        AdCampaignEvent event = new AdCampaignEvent();
        event.setCampaign(campaign);
        event.setEventType(eventType);
        eventRepository.save(event);
    }

    private boolean isCurrentlyEligible(AdCampaign campaign, Instant now) {
        if (campaign.getStatus() != CampaignStatus.ACTIVE) {
            return false;
        }
        if (campaign.getStartsAt().isAfter(now) || !campaign.getEndsAt().isAfter(now)) {
            return false;
        }
        Shop shop = campaign.getShop();
        if (shop == null || shop.getVerificationStatus() == ShopVerificationStatus.SUSPENDED) {
            return false;
        }
        boolean ownerActive = (shop.getOwnerCustomer() != null
                && shop.getOwnerCustomer().getStatus() == UserStatus.ACTIVE)
                || (shop.getOwnerArtisan() != null
                && shop.getOwnerArtisan().getStatus() == UserStatus.ACTIVE);
        if (!ownerActive) {
            return false;
        }
        if (campaign.getTargetType() == CampaignTargetType.PRODUCT) {
            Product product = campaign.getProduct();
            return product != null
                    && product.getPublicationStatus() == ProductPublicationStatus.ACTIVE
                    && (product.getModerationStatus() == ProductModerationStatus.NORMAL
                        || product.getModerationStatus() == ProductModerationStatus.REPORTED);
        }
        return true;
    }

    private void syncProductSponsoredFlag(Product product, Instant now) {
        if (product == null) {
            return;
        }
        boolean active = campaignRepository.existsCurrentlyActiveForProduct(
                product.getId(), CampaignStatus.ACTIVE, now);
        product.setSponsored(active);
        productRepository.save(product);
    }

    private CampaignResponse toResponse(AdCampaign campaign) {
        long impressions = eventRepository.countByCampaign_IdAndEventType(
                campaign.getId(), CampaignEventType.IMPRESSION);
        long clicks = eventRepository.countByCampaign_IdAndEventType(
                campaign.getId(), CampaignEventType.CLICK);
        return CampaignResponse.from(campaign, impressions, clicks);
    }

    private Shop findActiveOwnerShop(Authentication authentication) {
        boolean artisanRole = hasAuthority(authentication, "ROLE_ARTISAN");
        boolean customerRole = hasAuthority(authentication, "ROLE_CUSTOMER");

        if (artisanRole) {
            Artisan artisan = artisanRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            if (artisan.getStatus() != UserStatus.ACTIVE) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return shopRepository.findByOwnerArtisan_Id(artisan.getId())
                    .orElseThrow(() -> notFound("Create a shop profile before creating campaigns."));
        }
        if (customerRole) {
            Customer customer = customerRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            if (customer.getStatus() != UserStatus.ACTIVE) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return shopRepository.findByOwnerCustomer_Id(customer.getId())
                    .orElseThrow(() -> notFound("Create a shop profile before creating campaigns."));
        }
        throw new AccessDeniedException("Only shop owners may manage campaigns.");
    }

    private boolean hasAuthority(Authentication authentication, String authority) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(authority::equals);
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
