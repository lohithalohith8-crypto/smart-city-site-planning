/**
 * Smart City Tumakuru - Citizen Amenities Portal
 * Multi-Page Interactive Application Controller with Interactive Maps
 * Page 1: Only Areas Showcase (Cards Grid / Tumakuru City Map)
 * Page 2: Separate Next Page showing Facilities of Selected Area (Cards / Interactive Map)
 */

// Bulletproof Storage Helper (Handles local file:// DOMException / SecurityError)
const SafeStorage = {
    _memory: {},
    getItem(key) {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                return window.localStorage.getItem(key);
            }
        } catch (e) {}
        try {
            if (typeof window !== "undefined" && window.sessionStorage) {
                return window.sessionStorage.getItem(key);
            }
        } catch (e) {}
        return this._memory[key] || null;
    },
    setItem(key, value) {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                window.localStorage.setItem(key, value);
                return;
            }
        } catch (e) {}
        try {
            if (typeof window !== "undefined" && window.sessionStorage) {
                window.sessionStorage.setItem(key, value);
                return;
            }
        } catch (e) {}
        this._memory[key] = String(value);
    },
    removeItem(key) {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                window.localStorage.removeItem(key);
            }
        } catch (e) {}
        try {
            if (typeof window !== "undefined" && window.sessionStorage) {
                window.sessionStorage.removeItem(key);
            }
        } catch (e) {}
        delete this._memory[key];
    }
};

class SmartCityApp {
    constructor() {
        // Expose globally for any inline onclick handlers
        window.app = this;

        // App State
        this.currentUser = null;
        this.currentPage = "login"; // "login" | "areas" | "facilities" | "map"
        this.selectedAreaId = "sira-gate";
        this.currentSpotlightIndex = 0;
        this.selectedCategory = "all";
        this.searchQuery = "";
        this.onlyOpenFilter = false;

        // View Mode States
        this.areasViewMode = "cards"; // "cards" (map opens as separate page now)
        this.facilitiesViewMode = "cards"; // "cards" (map opens as separate page now)

        // Map Page State
        this.mapPageFromPage = "areas"; // which page launched the map
        this.mapPageAreaFilter = "all"; // "all" or specific area id
        this.mapPageCategoryFilter = "all"; // "all" or specific category id
        this.dedicatedMap = null;
        this.dedicatedMapMarkers = [];

        // Leaflet Map Instances & Marker Registries
        this.cityMap = null;
        this.facilitiesMap = null;
        this.cityMapMarkers = [];
        this.facilitiesMapMarkers = [];

        // Multi-Page Containers
        this.pages = {
            login: document.getElementById("login-view"),
            areas: document.getElementById("page-areas"),
            facilities: document.getElementById("page-facilities"),
            map: document.getElementById("page-map"),
            layout: document.getElementById("page-layout"),
            blueprint: document.getElementById("page-blueprint"),
            booking: document.getElementById("page-booking")
        };

        // Layout & Blueprint State
        this.selectedSiteId = null;
        this.blueprintMode = "ground"; // "ground" | "first" | "plot"
        this.blueprintZoom = 1;
        this.cancelledPhones = new Set(JSON.parse(SafeStorage.getItem("cancelled_booking_phones") || "[]"));
        this.cancelledEmails = new Set(JSON.parse(SafeStorage.getItem("cancelled_booking_emails") || "[]"));

        // Login Form Elements
        this.loginForm = document.getElementById("login-form");
        this.usernameInput = document.getElementById("username");
        this.passwordInput = document.getElementById("password");
        this.rememberMeCheckbox = document.getElementById("remember-me");
        this.togglePasswordBtn = document.getElementById("toggle-password");
        this.logoutBtn = document.getElementById("logout-btn");
        this.logoutBtn2 = document.getElementById("logout-btn-2");
        this.displayUserName = document.getElementById("display-user-name");
        this.displayUserRole = document.getElementById("display-user-role");

        // Page 1: Areas Elements
        this.areasGrid = document.getElementById("areas-grid");
        this.spotlightStepBadge = document.getElementById("spotlight-step-badge");
        this.spotlightPincode = document.getElementById("spotlight-pincode");
        this.spotlightTitle = document.getElementById("spotlight-title");
        this.spotlightKannada = document.getElementById("spotlight-kannada");
        this.spotlightDesc = document.getElementById("spotlight-desc");
        this.spotlightDots = document.getElementById("spotlight-dots");
        this.spotlightPrevBtn = document.getElementById("spotlight-prev-btn");
        this.spotlightNextBtn = document.getElementById("spotlight-next-btn");
        this.spotlightActionBtn = document.getElementById("spotlight-action-btn");
        this.totalFacilitiesCount = document.getElementById("total-facilities-count");

        // Page 1: Map Elements
        this.btnAreasCardsView = document.getElementById("btn-areas-cards-view");
        this.btnAreasMapView = document.getElementById("btn-areas-map-view");
        this.cityOverviewMapWrapper = document.getElementById("city-overview-map-wrapper");
        this.cityMapContainer = document.getElementById("city-map-container");

        // Page 2: Facilities Elements
        this.navBackToAreasBtn = document.getElementById("nav-back-to-areas-btn");
        this.breadcrumbBackBtn = document.getElementById("breadcrumb-back-btn");
        this.bottomReturnBtn = document.getElementById("bottom-return-btn");
        this.breadcrumbCurrentArea = document.getElementById("breadcrumb-current-area");
        this.navFacilityAreaName = document.getElementById("nav-facility-area-name");
        this.navFacilityAreaKannada = document.getElementById("nav-facility-area-kannada");

        this.currentAreaTitle = document.getElementById("current-area-title");
        this.currentAreaKannada = document.getElementById("current-area-kannada");
        this.currentAreaDesc = document.getElementById("current-area-desc");
        this.currentAreaPincode = document.getElementById("current-area-pincode");

        this.areaSwitcherPills = document.getElementById("area-switcher-pills");
        this.categoryTabs = document.getElementById("category-tabs");
        this.facilitiesGrid = document.getElementById("facilities-grid");
        this.facilitiesResultsCount = document.getElementById("facilities-results-count");
        this.emptyStateCard = document.getElementById("empty-state-card");

        this.globalSearchInput = document.getElementById("global-search-input");
        this.clearSearchBtn = document.getElementById("clear-search-btn");
        this.toggle24x7Filter = document.getElementById("toggle-24x7-filter");
        this.resetFiltersBtn = document.getElementById("reset-filters-btn");

        // Page 2: Map Elements
        this.btnFacilitiesCardsView = document.getElementById("btn-facilities-cards-view");
        this.btnFacilitiesMapView = document.getElementById("btn-facilities-map-view");
        this.facilitiesMapWrapper = document.getElementById("facilities-map-wrapper");
        this.facilitiesMapContainer = document.getElementById("facilities-map-container");
        this.mapAreaNameLabel = document.getElementById("map-area-name-label");
        this.btnRecenterFacilitiesMap = document.getElementById("btn-recenter-facilities-map");

        // Modal Elements
        this.facilityModal = document.getElementById("facility-modal-backdrop");
        this.modalBodyContent = document.getElementById("modal-body-content");
        this.modalCloseBtn = document.getElementById("modal-close-btn");

        // Initialize application
        this.init();
    }

    init() {
        this.setupAuthListeners();
        this.setupNavigationListeners();
        this.setupPage2FilterListeners();
        this.setupMapListeners();
        this.setupMapPageListeners();
        this.setupLayoutAndBlueprintListeners();
        this.updateTotalMetrics();

        // Check if user has an existing saved session
        this.checkExistingSession();

        // If not logged in, show login page
        if (!this.currentUser) {
            this.showPage("login");
        }
    }

    /* ======================================================================
       PAGE ROUTER & MULTI-PAGE SWITCHING
       ====================================================================== */
    showPage(pageName) {
        this.currentPage = pageName;

        Object.keys(this.pages).forEach(key => {
            const pageEl = this.pages[key];
            if (!pageEl) return;

            if (key === pageName) {
                pageEl.classList.add("active-page");
                pageEl.style.display = "flex";
            } else {
                pageEl.classList.remove("active-page");
                pageEl.style.display = "none";
            }
        });

        // Invalidate map size if navigating to a page with maps
        setTimeout(() => {
            if (pageName === "areas" && this.cityMap && this.areasViewMode === "map") {
                this.cityMap.invalidateSize();
            } else if (pageName === "facilities" && this.facilitiesMap && this.facilitiesViewMode === "map") {
                this.facilitiesMap.invalidateSize();
            } else if (pageName === "map" && this.dedicatedMap) {
                this.dedicatedMap.invalidateSize();
            }
        }, 200);

        // Always scroll to the top of the newly displayed page
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    showAreasPage() {
        this.showPage("areas");
        this.renderAreaCards();
        this.renderSpotlight(this.currentSpotlightIndex);
    }

    /* Navigates from Page 1 (Areas) to Page 2 (Single Layout & Site Planning) for a selected area */
    navigateToArea(areaId) {
        this.navigateToLayout(areaId);
    }

    /* Opens the Facilities page for the selected area */
    navigateToFacilities(areaId, categoryId = "all") {
        if (!window.SMART_CITY_DATA) return;
        const areaIndex = SMART_CITY_DATA.areas.findIndex(a => a.id === areaId);
        if (areaIndex === -1) return;
        const area = SMART_CITY_DATA.areas[areaIndex];

        this.selectedAreaId = areaId;
        this.currentSpotlightIndex = areaIndex;
        this.selectedCategory = categoryId || "all";

        // Update Page 2 Header & Breadcrumb
        if (this.navFacilityAreaName) this.navFacilityAreaName.textContent = area.name;
        if (this.navFacilityAreaKannada) this.navFacilityAreaKannada.textContent = area.kannadaName;
        if (this.breadcrumbCurrentArea) this.breadcrumbCurrentArea.textContent = area.name;
        if (this.mapAreaNameLabel) this.mapAreaNameLabel.textContent = `Interactive Map of ${area.name} Facilities`;

        // Update Page 2 Context Banner
        if (this.currentAreaTitle) this.currentAreaTitle.textContent = `${area.name} - Public Facilities`;
        if (this.currentAreaKannada) this.currentAreaKannada.textContent = `${area.kannadaName} ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳು`;
        if (this.currentAreaDesc) this.currentAreaDesc.textContent = `${area.tagline} — ${area.shortDesc}`;
        if (this.currentAreaPincode) this.currentAreaPincode.textContent = `PIN: ${area.pincode}`;

        // Render Page 2 elements
        this.renderAreaSwitcherPills();
        this.renderCategoryTabs();
        this.renderFacilities();

        // Switch to Facilities Page
        this.showPage("facilities");
        this.showToast(`Opened ${area.name} facilities`, "info");
    }

    /* ======================================================================
       INTERACTIVE MAP CONTROLLERS (LEAFLET & OPENSTREETMAP)
       ====================================================================== */
    setupMapListeners() {
        // Page 1 "Open Full Map Page" button -> opens #page-map (from areas context)
        if (this.btnAreasMapView) {
            this.btnAreasMapView.addEventListener("click", () => this.openMapPage("areas"));
        }

        // Page 2 "Open Full Map Page" button -> opens #page-map (from facilities context)
        if (this.btnFacilitiesMapView) {
            this.btnFacilitiesMapView.addEventListener("click", () => this.openMapPage("facilities"));
        }

        // Page 2 Recenter Map Button (kept for inline map if still used)
        if (this.btnRecenterFacilitiesMap) {
            this.btnRecenterFacilitiesMap.addEventListener("click", () => {
                const area = SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId);
                if (area && this.facilitiesMap) {
                    this.facilitiesMap.setView([area.lat, area.lng], 15, { animate: true });
                }
            });
        }
    }

    setAreasViewMode(mode) {
        this.areasViewMode = mode;
        if (mode === "cards") {
            if (this.btnAreasCardsView) this.btnAreasCardsView.classList.add("active");
            if (this.btnAreasMapView) this.btnAreasMapView.classList.remove("active");
            if (this.areasGrid) this.areasGrid.classList.remove("hidden");
            if (this.cityOverviewMapWrapper) this.cityOverviewMapWrapper.classList.add("hidden");
        } else {
            if (this.btnAreasCardsView) this.btnAreasCardsView.classList.remove("active");
            if (this.btnAreasMapView) this.btnAreasMapView.classList.add("active");
            if (this.areasGrid) this.areasGrid.classList.add("hidden");
            if (this.cityOverviewMapWrapper) this.cityOverviewMapWrapper.classList.remove("hidden");

            // Initialize or invalidate city map
            setTimeout(() => {
                if (!this.cityMap) {
                    this.initCityMap();
                } else {
                    this.cityMap.invalidateSize();
                }
            }, 100);
        }
    }

    setFacilitiesViewMode(mode) {
        this.facilitiesViewMode = mode;
        if (mode === "cards") {
            if (this.btnFacilitiesCardsView) this.btnFacilitiesCardsView.classList.add("active");
            if (this.btnFacilitiesMapView) this.btnFacilitiesMapView.classList.remove("active");
            if (this.facilitiesGrid) this.facilitiesGrid.classList.remove("hidden");
            if (this.facilitiesMapWrapper) this.facilitiesMapWrapper.classList.add("hidden");
        } else {
            if (this.btnFacilitiesCardsView) this.btnFacilitiesCardsView.classList.remove("active");
            if (this.btnFacilitiesMapView) this.btnFacilitiesMapView.classList.add("active");
            if (this.facilitiesGrid) this.facilitiesGrid.classList.add("hidden");
            if (this.facilitiesMapWrapper) this.facilitiesMapWrapper.classList.remove("hidden");

            // Initialize or render facilities map
            setTimeout(() => {
                if (!this.facilitiesMap) {
                    this.initFacilitiesMap();
                } else {
                    this.facilitiesMap.invalidateSize();
                    const area = SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId);
                    if (area) {
                        this.facilitiesMap.setView([area.lat, area.lng], 15);
                    }
                }
            }, 100);
        }
    }

    /* Page 1: City Overview Map */
    initCityMap() {
        if (typeof L === "undefined" || !this.cityMapContainer) return;

        try {
            // Tumakuru Center Coordinates
            const center = [13.345, 77.102];
            this.cityMap = L.map("city-map-container", {
                zoomControl: true,
                attributionControl: true
            }).setView(center, 13);

            this._attachMapTypeLayers(this.cityMap);

            // Add markers for all 5 areas on Tumakuru map
            SMART_CITY_DATA.areas.forEach(area => {
                const areaIcon = L.divIcon({
                    className: "custom-area-pin-wrapper",
                    html: `
                        <div class="custom-area-pin">
                            <i class="fa-solid fa-location-dot"></i>
                            <span>${area.name}</span>
                        </div>
                    `,
                    iconSize: [120, 36],
                    iconAnchor: [60, 18]
                });

                const popupHtml = `
                    <div class="map-popup-card">
                        <div class="popup-header">
                            <div class="popup-icon" style="background: var(--primary);">
                                <i class="fa-solid fa-city"></i>
                            </div>
                            <div>
                                <h4 class="popup-title">${area.name}</h4>
                                <div class="popup-kannada">${area.kannadaName}</div>
                            </div>
                        </div>
                        <div class="popup-info-row">
                            <i class="fa-solid fa-map-pin"></i>
                            <span>PIN Code: ${area.pincode} &bull; ${area.badge}</span>
                        </div>
                        <div class="popup-info-row">
                            <i class="fa-solid fa-layer-group"></i>
                            <span>${area.facilities.length} Public Amenities (Schools, Hospitals, Police, Banks, etc.)</span>
                        </div>
                        <div class="popup-actions" style="margin-top: 8px;">
                            <button type="button" class="btn-popup-action" style="background: var(--primary); color: #fff;" onclick="window.app.navigateToArea('${area.id}')">
                                Open Facilities on Page 2 &rarr;
                            </button>
                        </div>
                    </div>
                `;

                const marker = L.marker([area.lat, area.lng], { icon: areaIcon }).addTo(this.cityMap);
                marker.bindPopup(popupHtml);
                this.cityMapMarkers.push(marker);
            });

            setTimeout(() => {
                if (this.cityMap) this.cityMap.invalidateSize();
            }, 250);
        } catch (e) {
            console.error("Leaflet map initialization error:", e);
        }
    }

    /* Page 2: Facilities Interactive Map */
    initFacilitiesMap() {
        if (typeof L === "undefined" || !this.facilitiesMapContainer) return;

        try {
            const area = SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId) || SMART_CITY_DATA.areas[0];
            this.facilitiesMap = L.map("facilities-map-container", {
                zoomControl: true,
                attributionControl: true
            }).setView([area.lat, area.lng], 15);

            this._attachMapTypeLayers(this.facilitiesMap);

            // Render facilities markers
            this.updateFacilitiesMapMarkers();

            setTimeout(() => {
                if (this.facilitiesMap) this.facilitiesMap.invalidateSize();
            }, 250);
        } catch (e) {
            console.error("Facilities map initialization error:", e);
        }
    }

    updateFacilitiesMapMarkers(filteredFacilities = null) {
        if (!this.facilitiesMap || typeof L === "undefined") return;

        // Clear existing markers
        this.facilitiesMapMarkers.forEach(m => this.facilitiesMap.removeLayer(m));
        this.facilitiesMapMarkers = [];

        const area = SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId);
        if (!area) return;

        const facilities = filteredFacilities || area.facilities;

        facilities.forEach(facility => {
            if (!facility.lat || !facility.lng) return;

            const catObj = SMART_CITY_DATA.categories.find(c => c.id === facility.category) || {
                icon: "fa-building",
                color: "#0284c7",
                label: "Facility"
            };

            const pinIcon = L.divIcon({
                className: "custom-map-pin-wrapper",
                html: `
                    <div class="custom-map-pin" style="background: ${catObj.color};">
                        <i class="fa-solid ${catObj.icon}"></i>
                    </div>
                `,
                iconSize: [36, 36],
                iconAnchor: [18, 36],
                popupAnchor: [0, -36]
            });

            const popupHtml = `
                <div class="map-popup-card">
                    <div class="popup-header">
                        <div class="popup-icon" style="background: ${catObj.color};">
                            <i class="fa-solid ${catObj.icon}"></i>
                        </div>
                        <div>
                            <span class="facility-type-badge" style="background: ${catObj.color}15; color: ${catObj.color}; font-size: 0.68rem;">
                                ${catObj.label.split("&")[0].trim()}
                            </span>
                            <h4 class="popup-title">${facility.name}</h4>
                            <div class="popup-kannada">${facility.kannadaName || ''}</div>
                        </div>
                    </div>
                    <div class="popup-info-row">
                        <i class="fa-solid fa-location-dot"></i>
                        <span>${facility.address}</span>
                    </div>
                    <div class="popup-info-row">
                        <i class="fa-regular fa-clock"></i>
                        <span>${facility.timing}</span>
                    </div>
                    <div class="popup-info-row">
                        <i class="fa-solid fa-phone"></i>
                        <span>${facility.phone}</span>
                    </div>
                    <div class="popup-actions">
                        <a href="tel:${facility.phone.replace(/[^0-9+]/g, '')}" class="btn-popup-action">
                            <i class="fa-solid fa-phone"></i> Call
                        </a>
                        <button type="button" class="btn-popup-action" style="background: var(--primary); color: #fff;" onclick="window.app.getDirections('${facility.name.replace(/'/g, "\\'")}', '${area.name}')">
                            <i class="fa-solid fa-diamond-turn-right"></i> Maps Route
                        </button>
                    </div>
                </div>
            `;

            const marker = L.marker([facility.lat, facility.lng], { icon: pinIcon }).addTo(this.facilitiesMap);
            marker.bindPopup(popupHtml);
            this.facilitiesMapMarkers.push(marker);
        });

        // Set map view to area center
        if (facilities.length > 0) {
            this.facilitiesMap.setView([area.lat, area.lng], 15);
        }
    }

    /* ======================================================================
       DEDICATED FULL MAP PAGE (PAGE 3)
       ====================================================================== */

    /**
     * Opens the separate dedicated map page (#page-map).
     * @param {string} fromPage - "areas" or "facilities" (used for back button destination)
     */
    openMapPage(fromPage) {
        this.mapPageFromPage = fromPage || "areas";

        // If launching from facilities, pre-select that area; otherwise show all
        if (fromPage === "facilities") {
            this.mapPageAreaFilter = this.selectedAreaId;
        } else {
            this.mapPageAreaFilter = "all";
        }
        this.mapPageCategoryFilter = "all";

        // Update back-button label
        const backLabel = document.getElementById("map-page-back-label");
        if (backLabel) {
            backLabel.textContent = fromPage === "facilities"
                ? `\u2190 Back to ${SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId)?.name || 'Facilities'}`
                : "\u2190 Back to Areas";
        }

        // Update subtitle
        const subtitle = document.getElementById("map-page-subtitle");
        if (subtitle) {
            const areaName = this.mapPageAreaFilter === "all"
                ? "All 5 Areas"
                : (SMART_CITY_DATA.areas.find(a => a.id === this.mapPageAreaFilter)?.name || "");
            subtitle.textContent = `${areaName} \u2022 All Facilities`;
        }

        // Build area filter pills
        this._renderMapAreaPills();

        // Build category filter pills
        this._renderMapCategoryPills();

        // Show page
        this.showPage("map");

        // Init or refresh dedicated map
        setTimeout(() => {
            if (!this.dedicatedMap) {
                this._initDedicatedMap();
            } else {
                this.dedicatedMap.invalidateSize();
                this._refreshDedicatedMapMarkers();
            }
        }, 150);
    }

    _renderMapAreaPills() {
        const container = document.getElementById("map-area-pills");
        if (!container || !window.SMART_CITY_DATA) return;
        container.innerHTML = "";

        // "All 5 Areas" pill
        const allBtn = document.createElement("button");
        allBtn.type = "button";
        allBtn.className = `btn-map-area-pill ${this.mapPageAreaFilter === "all" ? "active" : ""}`;
        allBtn.dataset.areaId = "all";
        allBtn.innerHTML = `<i class="fa-solid fa-globe"></i> All 5 Areas`;
        allBtn.addEventListener("click", () => {
            this.mapPageAreaFilter = "all";
            this._renderMapAreaPills();
            this._refreshDedicatedMapMarkers();
            this._updateMapPageSubtitle();
        });
        container.appendChild(allBtn);

        // Individual area pills
        SMART_CITY_DATA.areas.forEach(area => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `btn-map-area-pill ${this.mapPageAreaFilter === area.id ? "active" : ""}`;
            btn.dataset.areaId = area.id;
            btn.textContent = area.name;
            btn.addEventListener("click", () => {
                this.mapPageAreaFilter = area.id;
                this._renderMapAreaPills();
                this._refreshDedicatedMapMarkers();
                this._updateMapPageSubtitle();
            });
            container.appendChild(btn);
        });
    }

    _renderMapCategoryPills() {
        const container = document.getElementById("map-category-pills");
        if (!container || !window.SMART_CITY_DATA) return;
        container.innerHTML = "";

        SMART_CITY_DATA.categories.forEach(cat => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `btn-map-area-pill ${this.mapPageCategoryFilter === cat.id ? "active" : ""}`;
            btn.dataset.catId = cat.id;
            const label = cat.id === "all" ? "All" : cat.label.split("&")[0].trim();
            btn.innerHTML = `<i class="fa-solid ${cat.icon}"></i> ${label}`;
            if (this.mapPageCategoryFilter !== cat.id && cat.id !== "all") {
                btn.style.borderLeftColor = cat.color;
                btn.style.borderLeftWidth = "3px";
            }
            btn.addEventListener("click", () => {
                this.mapPageCategoryFilter = cat.id;
                this._renderMapCategoryPills();
                this._refreshDedicatedMapMarkers();
            });
            container.appendChild(btn);
        });
    }

    _updateMapPageSubtitle() {
        const subtitle = document.getElementById("map-page-subtitle");
        if (!subtitle) return;
        const areaName = this.mapPageAreaFilter === "all"
            ? "All 5 Areas"
            : (SMART_CITY_DATA.areas.find(a => a.id === this.mapPageAreaFilter)?.name || "");
        const catName = this.mapPageCategoryFilter === "all"
            ? "All Facilities"
            : (SMART_CITY_DATA.categories.find(c => c.id === this.mapPageCategoryFilter)?.label?.split("&")[0].trim() || "");
        subtitle.textContent = `${areaName} \u2022 ${catName}`;
    }

    _attachMapTypeLayers(mapInstance) {
        if (!mapInstance || typeof L === "undefined") return;

        const defaultLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Smart City Tumakuru',
            maxZoom: 19
        });

        const satelliteLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
            attribution: 'Tiles &copy; Esri &mdash; Esri, Maxar, Earthstar Geographics | Smart City Tumakuru',
            maxZoom: 19
        });

        defaultLayer.addTo(mapInstance);

        L.control.layers(
            {
                "Default Map": defaultLayer,
                "Satellite Map": satelliteLayer
            },
            null,
            { position: "topright", collapsed: false }
        ).addTo(mapInstance);
    }

    _initDedicatedMap() {
        if (typeof L === "undefined") return;
        const container = document.getElementById("dedicated-full-map");
        if (!container) return;

        try {
            const center = [13.345, 77.102];
            this.dedicatedMap = L.map("dedicated-full-map", {
                zoomControl: true,
                attributionControl: true
            }).setView(center, 13);

            this._attachMapTypeLayers(this.dedicatedMap);

            this._refreshDedicatedMapMarkers();

            setTimeout(() => {
                if (this.dedicatedMap) this.dedicatedMap.invalidateSize();
            }, 300);
        } catch (e) {
            console.error("Dedicated map init error:", e);
        }
    }

    _refreshDedicatedMapMarkers() {
        if (!this.dedicatedMap || typeof L === "undefined" || !window.SMART_CITY_DATA) return;

        // Clear old markers & area circles
        this.dedicatedMapMarkers.forEach(m => this.dedicatedMap.removeLayer(m));
        this.dedicatedMapMarkers = [];

        // Collect facilities based on current filters
        let facilities = [];
        const areas = this.mapPageAreaFilter === "all"
            ? SMART_CITY_DATA.areas
            : SMART_CITY_DATA.areas.filter(a => a.id === this.mapPageAreaFilter);

        const areaColors = {
            "sira-gate": "#2563eb",
            "ss-puram": "#059669",
            "vinayaka-nagara": "#7c3aed",
            "bhadramma-circle": "#ea580c",
            "yallapura": "#0284c7"
        };

        // Show only Area Name labels on the map
        areas.forEach(area => {
            if (area.lat && area.lng) {
                const color = areaColors[area.id] || "#0284c7";
                const labelIcon = L.divIcon({
                    className: "map-area-round-label-wrapper",
                    html: `<div class="map-area-round-label" style="border-color: ${color}; color: ${color};">
                               <span>${area.name}</span>
                           </div>`,
                    iconSize: [140, 28],
                    iconAnchor: [70, 14]
                });
                const labelMarker = L.marker([area.lat, area.lng], { icon: labelIcon, zIndexOffset: 500 }).addTo(this.dedicatedMap);
                labelMarker.bindPopup(`
                    <div class="map-popup-card">
                        <h4 class="popup-title">${area.name} (${area.kannadaName})</h4>
                        <div style="font-size:0.78rem; color:#475569; margin:4px 0 8px;">PIN: ${area.pincode} &bull; ${area.facilities.length} Public Facilities</div>
                        <button type="button" class="btn-popup-action" style="background: var(--primary); color: #fff; width: 100%;"
                            onclick="window.app.navigateToLayout('${area.id}')">
                            <i class="fa-solid fa-drafting-compass"></i> Open ${area.name} Layout
                        </button>
                    </div>
                `);
                this.dedicatedMapMarkers.push(labelMarker);

                // Render the area's Layout & Site Plots directly on the map
                const layout = SMART_CITY_DATA.layouts ? SMART_CITY_DATA.layouts[area.id] : null;
                if (layout && layout.sites && layout.sites.length) {
                    const baseLat = area.lat + 0.0010;
                    const baseLng = area.lng + 0.0008;
                    const plotH = 0.00075;
                    const plotW = 0.00075;
                    const gapLng = 0.00018;
                    const roadGapLat = 0.00045;

                    const layoutBounds = [
                        [baseLat - 0.0002, baseLng - 0.0002],
                        [baseLat + plotH * 2 + roadGapLat + 0.0003, baseLng + plotW * 4 + gapLng * 3 + 0.0002]
                    ];

                    const layoutBoundary = L.rectangle(layoutBounds, {
                        color: color,
                        weight: 2,
                        dashArray: "5, 5",
                        fillColor: "#0f172a",
                        fillOpacity: 0.08
                    }).addTo(this.dedicatedMap);
                    layoutBoundary.bindPopup(`
                        <div class="map-popup-card">
                            <h4 class="popup-title">${layout.layoutName}</h4>
                            <div style="font-size:0.76rem; color:#475569; margin:4px 0 8px;">
                                ${layout.approvalNo} &bull; ${layout.totalExtent} &bull; Base: ${this.formatINR(layout.baseRatePerSqFt)}/sq.ft
                            </div>
                            <button type="button" class="btn-popup-action" style="background: var(--primary); color: #fff; width: 100%;"
                                onclick="window.app.navigateToLayout('${area.id}')">
                                <i class="fa-solid fa-drafting-compass"></i> Open Layout &amp; Cost Calculator
                            </button>
                        </div>
                    `);
                    this.dedicatedMapMarkers.push(layoutBoundary);

                    // Layout title pill above the plot grid
                    const layoutTitleIcon = L.divIcon({
                        className: "map-area-round-label-wrapper",
                        html: `<div class="map-area-round-label" style="border-color: #0f172a; color: #0f172a; font-size: 0.7rem; padding: 2px 9px;">
                                   <i class="fa-solid fa-drafting-compass" style="color:${color};"></i>
                                   <span>${layout.layoutName}</span>
                               </div>`,
                        iconSize: [210, 22],
                        iconAnchor: [105, 11]
                    });
                    const layoutTitleMarker = L.marker(
                        [baseLat + plotH * 2 + roadGapLat + 0.00045, baseLng + (plotW * 4 + gapLng * 3) / 2],
                        { icon: layoutTitleIcon, zIndexOffset: 450 }
                    ).addTo(this.dedicatedMap);
                    layoutTitleMarker.on("click", () => this.navigateToLayout(area.id));
                    this.dedicatedMapMarkers.push(layoutTitleMarker);

                    // Draw individual site plots (2 rows of 4)
                    layout.sites.forEach((site, idx) => {
                        const row = idx < 4 ? 1 : 0;
                        const col = idx % 4;
                        const sLat = baseLat + row * (plotH + roadGapLat);
                        const sLng = baseLng + col * (plotW + gapLng);
                        const statusKey = (site.status || "Available").toLowerCase();
                        const siteColor = statusKey === "booked" ? "#dc2626" : statusKey === "reserved" ? "#d97706" : "#059669";
                        const sqft = site.width * site.length;
                        const totalCost = sqft * site.ratePerSqFt;

                        const siteRect = L.rectangle(
                            [[sLat, sLng], [sLat + plotH, sLng + plotW]],
                            {
                                color: siteColor,
                                weight: 2,
                                fillColor: siteColor,
                                fillOpacity: 0.45
                            }
                        ).addTo(this.dedicatedMap);

                        siteRect.bindTooltip(`Site #${site.siteNo} (${site.width}×${site.length} ft) • ${site.status}`, {
                            direction: "top",
                            sticky: true
                        });

                        siteRect.bindPopup(`
                            <div class="map-popup-card">
                                <h4 class="popup-title">Site #${site.siteNo} &bull; ${site.status}</h4>
                                <div style="font-size:0.78rem; color:#475569; margin:4px 0 8px;">
                                    <strong>${site.width} ft &times; ${site.length} ft</strong> (${sqft.toLocaleString("en-IN")} Sq. Ft.)<br>
                                    Rate: ${this.formatINR(site.ratePerSqFt)}/sq.ft &bull; Cost: <strong>${this.formatINR(totalCost)}</strong>
                                </div>
                                <div class="popup-actions">
                                    <button type="button" class="btn-popup-action" style="background: #0a2540; color: #fff;"
                                        onclick="window.app.navigateToBlueprintFromMap('${area.id}', '${site.id}')">
                                        <i class="fa-solid fa-compass-drafting"></i> Blueprint
                                    </button>
                                    <button type="button" class="btn-popup-action" style="background: var(--primary); color: #fff;"
                                        onclick="window.app.navigateToLayout('${area.id}')">
                                        <i class="fa-solid fa-map"></i> Layout
                                    </button>
                                </div>
                            </div>
                        `);
                        this.dedicatedMapMarkers.push(siteRect);
                    });
                }
            }

            let areaFacilities = [...area.facilities];
            if (this.mapPageCategoryFilter !== "all") {
                areaFacilities = areaFacilities.filter(f => f.category === this.mapPageCategoryFilter);
            }
            areaFacilities.forEach(f => facilities.push({ ...f, _areaName: area.name, _areaLat: area.lat, _areaLng: area.lng }));
        });

        // Update counter
        const counter = document.getElementById("map-facilities-counter");
        if (counter) {
            counter.textContent = `Showing ${facilities.length} Facilities`;
        }

        // Render sidebar list
        this._renderMapSidebarList(facilities);

        // Plot markers
        facilities.forEach(facility => {
            const catObj = SMART_CITY_DATA.categories.find(c => c.id === facility.category) || {
                icon: "fa-building", color: "#0284c7", label: "Facility"
            };

            if (!facility.lat || !facility.lng) return;

            const pinIcon = L.divIcon({
                className: "custom-map-pin-wrapper",
                html: `<div class="custom-map-pin" style="background: ${catObj.color};"><i class="fa-solid ${catObj.icon}"></i></div>`,
                iconSize: [36, 36],
                iconAnchor: [18, 36],
                popupAnchor: [0, -38]
            });

            const popupHtml = `
                <div class="map-popup-card">
                    <div class="popup-header">
                        <div class="popup-icon" style="background: ${catObj.color};">
                            <i class="fa-solid ${catObj.icon}"></i>
                        </div>
                        <div>
                            <span class="facility-type-badge" style="background: ${catObj.color}15; color: ${catObj.color}; font-size: 0.68rem;">
                                ${catObj.label.split("&")[0].trim()}
                            </span>
                            <h4 class="popup-title">${facility.name}</h4>
                            <div class="popup-kannada">${facility.kannadaName || ""}</div>
                            <div style="font-size: 0.72rem; color: #64748b; margin-top: 2px;">${facility._areaName}</div>
                        </div>
                    </div>
                    <div class="popup-info-row"><i class="fa-solid fa-location-dot"></i><span>${facility.address}</span></div>
                    <div class="popup-info-row"><i class="fa-regular fa-clock"></i><span>${facility.timing}</span></div>
                    <div class="popup-info-row"><i class="fa-solid fa-phone"></i><span>${facility.phone}</span></div>
                    <div class="popup-actions">
                        <a href="tel:${facility.phone.replace(/[^0-9+]/g, '')}" class="btn-popup-action">
                            <i class="fa-solid fa-phone"></i> Call
                        </a>
                        <button type="button" class="btn-popup-action" style="background: var(--primary); color: #fff;"
                            onclick="window.app.getDirections('${facility.name.replace(/'/g, "\\'")}', '${facility._areaName}')">
                            <i class="fa-solid fa-diamond-turn-right"></i> Directions
                        </button>
                    </div>
                </div>
            `;

            const marker = L.marker([facility.lat, facility.lng], { icon: pinIcon }).addTo(this.dedicatedMap);
            marker.bindPopup(popupHtml, { maxWidth: 300 });
            this.dedicatedMapMarkers.push(marker);
        });

        // Recenter map to fit all visible markers
        if (facilities.length > 0) {
            if (this.mapPageAreaFilter !== "all") {
                const area = SMART_CITY_DATA.areas.find(a => a.id === this.mapPageAreaFilter);
                if (area) this.dedicatedMap.setView([area.lat, area.lng], 15, { animate: true });
            } else {
                this.dedicatedMap.setView([13.345, 77.102], 13, { animate: true });
            }
        }
    }

    _renderMapSidebarList(facilities) {
        const listEl = document.getElementById("sidebar-list-content");
        const titleEl = document.getElementById("sidebar-title");
        if (!listEl) return;

        if (titleEl) titleEl.textContent = `${facilities.length} Facilities`;
        listEl.innerHTML = "";

        if (facilities.length === 0) {
            listEl.innerHTML = `<div style="padding: 20px; text-align: center; color: #94a3b8;">
                <i class="fa-solid fa-magnifying-glass-location" style="font-size: 2rem; margin-bottom: 10px;"></i>
                <p>No facilities match the current filters.</p>
            </div>`;
            return;
        }

        facilities.forEach(facility => {
            const catObj = SMART_CITY_DATA.categories.find(c => c.id === facility.category) || {
                icon: "fa-building", color: "#0284c7", label: "Facility"
            };

            const item = document.createElement("div");
            item.className = "sidebar-facility-item";
            item.innerHTML = `
                <div class="sidebar-item-icon" style="background: ${catObj.color};">
                    <i class="fa-solid ${catObj.icon}"></i>
                </div>
                <div class="sidebar-item-info">
                    <div class="sidebar-item-title">${facility.name}</div>
                    <div class="sidebar-item-sub">${facility._areaName} &bull; ${catObj.label.split("&")[0].trim()}</div>
                    <div class="sidebar-item-sub">${facility.address}</div>
                </div>
            `;

            // Click sidebar item -> fly map to that marker + open popup
            item.addEventListener("click", () => {
                if (this.dedicatedMap && facility.lat && facility.lng) {
                    this.dedicatedMap.flyTo([facility.lat, facility.lng], 17, { animate: true, duration: 0.8 });
                    const marker = this.dedicatedMapMarkers.find(m => {
                        const ll = m.getLatLng();
                        return Math.abs(ll.lat - facility.lat) < 0.0001 && Math.abs(ll.lng - facility.lng) < 0.0001;
                    });
                    if (marker) setTimeout(() => marker.openPopup(), 900);
                }
            });

            listEl.appendChild(item);
        });
    }

    setupMapPageListeners() {
        // Back button on map page
        const backBtn = document.getElementById("map-page-back-btn");
        if (backBtn) {
            backBtn.addEventListener("click", () => {
                if (this.mapPageFromPage === "facilities") {
                    this.showPage("facilities");
                } else {
                    this.showAreasPage();
                }
            });
        }

        // Logout from map page
        const logoutMapBtn = document.getElementById("logout-btn-map");
        if (logoutMapBtn) {
            logoutMapBtn.addEventListener("click", () => this.handleLogout());
        }

        // Recenter button
        const recenterBtn = document.getElementById("btn-recenter-full-map");
        if (recenterBtn) {
            recenterBtn.addEventListener("click", () => {
                if (!this.dedicatedMap) return;
                if (this.mapPageAreaFilter !== "all") {
                    const area = SMART_CITY_DATA.areas.find(a => a.id === this.mapPageAreaFilter);
                    if (area) this.dedicatedMap.flyTo([area.lat, area.lng], 15, { animate: true });
                } else {
                    this.dedicatedMap.flyTo([13.345, 77.102], 13, { animate: true });
                }
            });
        }

        // Sidebar toggle button
        const toggleSidebarBtn = document.getElementById("btn-toggle-map-sidebar");
        const sidebar = document.getElementById("map-facilities-sidebar");
        if (toggleSidebarBtn && sidebar) {
            toggleSidebarBtn.addEventListener("click", () => {
                sidebar.classList.toggle("hidden");
            });
        }

        // Close sidebar button
        const closeSidebarBtn = document.getElementById("close-map-sidebar-btn");
        if (closeSidebarBtn && sidebar) {
            closeSidebarBtn.addEventListener("click", () => {
                sidebar.classList.add("hidden");
            });
        }
    }

    /* ======================================================================
       AUTHENTICATION & SESSION MANAGEMENT
       ====================================================================== */
    setupAuthListeners() {
        // Toggle password visibility
        if (this.togglePasswordBtn && this.passwordInput) {
            this.togglePasswordBtn.addEventListener("click", () => {
                const isPassword = this.passwordInput.type === "password";
                this.passwordInput.type = isPassword ? "text" : "password";
                const icon = this.togglePasswordBtn.querySelector("i");
                if (icon) {
                    if (isPassword) {
                        icon.classList.remove("fa-eye");
                        icon.classList.add("fa-eye-slash");
                    } else {
                        icon.classList.remove("fa-eye-slash");
                        icon.classList.add("fa-eye");
                    }
                }
            });
        }

        // Quick Demo Fill buttons
        const btnCitizen = document.getElementById("demo-citizen-btn");
        if (btnCitizen) {
            btnCitizen.addEventListener("click", () => {
                this.fillLoginForm("tumkur.citizen@smartcity.gov", "Tumakuru@2026", "Citizen User", "Verified Citizen");
            });
        }

        const btnAdmin = document.getElementById("demo-admin-btn");
        if (btnAdmin) {
            btnAdmin.addEventListener("click", () => {
                this.fillLoginForm("tumkur.officer@smartcity.gov", "Admin@Tumkur2026", "Dr. B. Manjunath (Officer)", "Municipal Smart Officer");
            });
        }

        const btnGuest = document.getElementById("demo-guest-btn");
        if (btnGuest) {
            btnGuest.addEventListener("click", () => {
                this.fillLoginForm("visitor.tumkur@smartcity.gov", "Guest@2026", "Guest Explorer", "Guest Citizen");
            });
        }

        // Direct Skip Login Button
        const btnDirectSkip = document.getElementById("direct-skip-btn");
        if (btnDirectSkip) {
            btnDirectSkip.addEventListener("click", () => {
                this.fillLoginForm("citizen.tumkur@smartcity.gov", "Tumakuru@2026", "Citizen Explorer", "Verified Citizen");
                this.handleLogin(true);
            });
        }

        // Login form submit
        if (this.loginForm) {
            this.loginForm.addEventListener("submit", (e) => {
                e.preventDefault();
                this.handleLogin(false);
            });
        }

        // Logout from Page 1 or Page 2
        if (this.logoutBtn) {
            this.logoutBtn.addEventListener("click", () => this.handleLogout());
        }
        if (this.logoutBtn2) {
            this.logoutBtn2.addEventListener("click", () => this.handleLogout());
        }

        // Forgot password simulated helper
        const forgotLink = document.getElementById("forgot-password-link");
        if (forgotLink) {
            forgotLink.addEventListener("click", () => {
                this.showToast("For demo, click any of the Quick Demo buttons or enter any password.", "info");
            });
        }
    }

    fillLoginForm(user, pass, displayName, role) {
        if (this.usernameInput) this.usernameInput.value = user;
        if (this.passwordInput) this.passwordInput.value = pass;
        this.clearErrors();
        this.tempDisplayName = displayName;
        this.tempDisplayRole = role;
        this.showToast(`Autofilled credentials for ${displayName}`, "info");
    }

    clearErrors() {
        const uErr = document.getElementById("username-error");
        const pErr = document.getElementById("password-error");
        if (uErr) uErr.textContent = "";
        if (pErr) pErr.textContent = "";
        if (this.usernameInput) this.usernameInput.classList.remove("input-error");
        if (this.passwordInput) this.passwordInput.classList.remove("input-error");
    }

    handleLogin(skipValidation = false) {
        let username = this.usernameInput ? this.usernameInput.value.trim() : "";
        let password = this.passwordInput ? this.passwordInput.value.trim() : "";

        this.clearErrors();

        // Default fallback values
        if (!username) {
            username = "tumkur.citizen@smartcity.gov";
            if (this.usernameInput) this.usernameInput.value = username;
        }
        if (!password) {
            password = "Tumakuru@2026";
            if (this.passwordInput) this.passwordInput.value = password;
        }

        // Determine user profile
        let userDisplayName = this.tempDisplayName || "Citizen User";
        let userRole = this.tempDisplayRole || "Verified Citizen";

        const lowerUser = username.toLowerCase();
        if (lowerUser.includes("officer") || lowerUser.includes("admin")) {
            userDisplayName = "Dr. B. Manjunath (Officer)";
            userRole = "Municipal Smart Officer";
        } else if (lowerUser.includes("citizen")) {
            userDisplayName = "Citizen User";
            userRole = "Verified Citizen";
        } else if (lowerUser.includes("guest") || lowerUser.includes("visitor")) {
            userDisplayName = "Guest Explorer";
            userRole = "Guest Citizen";
        } else {
            const namePart = username.split("@")[0].replace(/[._-]/g, " ");
            userDisplayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
        }

        this.currentUser = {
            username: username,
            name: userDisplayName,
            role: userRole,
            loginTime: new Date().toISOString()
        };

        SafeStorage.setItem("tumakuru_smart_city_user", JSON.stringify(this.currentUser));

        // Update profile in navbar
        if (this.displayUserName) this.displayUserName.textContent = this.currentUser.name;
        if (this.displayUserRole) this.displayUserRole.textContent = this.currentUser.role;

        this.showToast(`Welcome to Smart City Tumakuru, ${this.currentUser.name}!`, "success");

        // Navigate to First Page: Only Areas!
        this.showAreasPage();
    }

    checkExistingSession() {
        const saved = SafeStorage.getItem("tumakuru_smart_city_user");
        if (saved) {
            try {
                this.currentUser = JSON.parse(saved);
                if (this.displayUserName) this.displayUserName.textContent = this.currentUser.name;
                if (this.displayUserRole) this.displayUserRole.textContent = this.currentUser.role;
                this.showAreasPage();
            } catch (e) {
                SafeStorage.removeItem("tumakuru_smart_city_user");
                this.currentUser = null;
            }
        }
    }

    handleLogout() {
        SafeStorage.removeItem("tumakuru_smart_city_user");
        this.currentUser = null;
        this.showPage("login");
        this.showToast("Signed out successfully from Smart City Tumakuru.", "info");
    }

    /* ======================================================================
       PAGE NAVIGATION LISTENERS (PAGE 1 <-> PAGE 2)
       ====================================================================== */
    setupNavigationListeners() {
        // Back buttons on Page 2 -> Return to Page 1 (Areas)
        if (this.navBackToAreasBtn) {
            this.navBackToAreasBtn.addEventListener("click", () => this.showAreasPage());
        }
        if (this.breadcrumbBackBtn) {
            this.breadcrumbBackBtn.addEventListener("click", () => this.showAreasPage());
        }
        if (this.bottomReturnBtn) {
            this.bottomReturnBtn.addEventListener("click", () => this.showAreasPage());
        }

        // Spotlight Previous / Next / Action buttons on Page 1
        if (this.spotlightPrevBtn) {
            this.spotlightPrevBtn.addEventListener("click", () => this.navigateSpotlight(-1));
        }
        if (this.spotlightNextBtn) {
            this.spotlightNextBtn.addEventListener("click", () => this.navigateSpotlight(1));
        }
        if (this.spotlightActionBtn) {
            this.spotlightActionBtn.addEventListener("click", () => {
                const area = SMART_CITY_DATA.areas[this.currentSpotlightIndex];
                if (area) {
                    this.navigateToArea(area.id);
                }
            });
        }
    }

    updateTotalMetrics() {
        if (!window.SMART_CITY_DATA || !SMART_CITY_DATA.areas) return;
        let count = 0;
        SMART_CITY_DATA.areas.forEach(a => {
            if (a.facilities) count += a.facilities.length;
        });
        if (this.totalFacilitiesCount) {
            this.totalFacilitiesCount.textContent = `${count}+`;
        }
    }

    /* ======================================================================
       PAGE 1: AREAS ONLY RENDERING (SPOTLIGHT & 5 CARDS)
       ====================================================================== */
    navigateSpotlight(direction) {
        if (!window.SMART_CITY_DATA || !SMART_CITY_DATA.areas.length) return;
        const total = SMART_CITY_DATA.areas.length;
        this.currentSpotlightIndex = (this.currentSpotlightIndex + direction + total) % total;
        this.renderSpotlight(this.currentSpotlightIndex);
    }

    renderSpotlight(index) {
        if (!window.SMART_CITY_DATA || !SMART_CITY_DATA.areas[index]) return;
        const area = SMART_CITY_DATA.areas[index];
        this.currentSpotlightIndex = index;

        if (this.spotlightStepBadge) {
            this.spotlightStepBadge.innerHTML = `<i class="fa-solid fa-compass"></i> Area ${index + 1} of ${SMART_CITY_DATA.areas.length}`;
        }
        if (this.spotlightPincode) {
            this.spotlightPincode.textContent = `PIN: ${area.pincode}`;
        }
        if (this.spotlightTitle) {
            this.spotlightTitle.textContent = area.name;
        }
        if (this.spotlightKannada) {
            this.spotlightKannada.textContent = area.kannadaName;
        }
        if (this.spotlightDesc) {
            this.spotlightDesc.textContent = `${area.tagline} — ${area.shortDesc}`;
        }
        if (this.spotlightActionBtn) {
            this.spotlightActionBtn.innerHTML = `<span>Open ${area.name} Layout &rarr;</span>`;
        }

        // Render 5 Indicator Dots
        if (this.spotlightDots) {
            this.spotlightDots.innerHTML = "";
            SMART_CITY_DATA.areas.forEach((a, i) => {
                const dot = document.createElement("div");
                dot.className = `spotlight-dot ${i === index ? "active" : ""}`;
                dot.title = `Area 0${i + 1}: ${a.name}`;
                dot.addEventListener("click", () => {
                    this.renderSpotlight(i);
                });
                this.spotlightDots.appendChild(dot);
            });
        }
    }

    /* Renders the 5 Surrounding Area Cards on Page 1 */
    renderAreaCards() {
        if (!this.areasGrid || !window.SMART_CITY_DATA) return;
        this.areasGrid.innerHTML = "";

        SMART_CITY_DATA.areas.forEach((area, index) => {
            const card = document.createElement("div");
            card.className = "area-card";
            card.dataset.areaId = area.id;

            card.innerHTML = `
                <div class="area-card-top-strip"></div>
                <div>
                    <div class="area-badge-row">
                        <span class="area-num-tag">AREA 0${index + 1}</span>
                        <span class="area-type-tag">${area.badge}</span>
                    </div>
                    <h3 class="area-card-title">${area.name}</h3>
                    <div class="area-card-kannada">${area.kannadaName}</div>
                    <p class="area-card-desc">${area.shortDesc}</p>
                </div>
                <div class="area-card-footer">
                    <div class="area-card-actions-row">
                        <button type="button" class="btn-area-facilities-pill" title="View Public Facilities in ${area.name}">
                            <i class="fa-solid fa-building-columns"></i>
                            <span>${area.facilities.length} Public Facilities</span>
                        </button>
                        <span class="area-select-indicator">
                            Open Layout &rarr;
                        </span>
                    </div>
                </div>
            `;

            const facBtn = card.querySelector(".btn-area-facilities-pill");
            if (facBtn) {
                facBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    this.navigateToFacilities(area.id);
                });
            }

            // Clicking any area card navigates directly to Page 2 (Layout) for that area!
            card.addEventListener("click", () => {
                this.navigateToArea(area.id);
            });

            this.areasGrid.appendChild(card);
        });
    }

    /* ======================================================================
       PAGE 2: FACILITIES ONLY RENDERING & FILTERS
       ====================================================================== */
    setupPage2FilterListeners() {
        // Search Input listener
        if (this.globalSearchInput) {
            this.globalSearchInput.addEventListener("input", (e) => {
                this.searchQuery = e.target.value.trim().toLowerCase();
                if (this.clearSearchBtn) {
                    if (this.searchQuery) {
                        this.clearSearchBtn.classList.add("visible");
                    } else {
                        this.clearSearchBtn.classList.remove("visible");
                    }
                }
                this.renderFacilities();
            });
        }

        // Clear search
        if (this.clearSearchBtn) {
            this.clearSearchBtn.addEventListener("click", () => {
                if (this.globalSearchInput) this.globalSearchInput.value = "";
                this.searchQuery = "";
                this.clearSearchBtn.classList.remove("visible");
                this.renderFacilities();
            });
        }

        // 24x7 filter toggle
        if (this.toggle24x7Filter) {
            this.toggle24x7Filter.addEventListener("change", (e) => {
                this.onlyOpenFilter = e.target.checked;
                this.renderFacilities();
            });
        }

        // Reset filters in empty state
        if (this.resetFiltersBtn) {
            this.resetFiltersBtn.addEventListener("click", () => {
                this.searchQuery = "";
                if (this.globalSearchInput) this.globalSearchInput.value = "";
                if (this.clearSearchBtn) this.clearSearchBtn.classList.remove("visible");
                this.onlyOpenFilter = false;
                if (this.toggle24x7Filter) this.toggle24x7Filter.checked = false;
                this.selectedCategory = "all";
                this.renderCategoryTabs();
                this.renderFacilities();
            });
        }

        // Modal close listeners
        if (this.modalCloseBtn) {
            this.modalCloseBtn.addEventListener("click", () => this.closeFacilityModal());
        }

        if (this.facilityModal) {
            this.facilityModal.addEventListener("click", (e) => {
                if (e.target === this.facilityModal) this.closeFacilityModal();
            });
        }

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && this.facilityModal && !this.facilityModal.classList.contains("hidden")) {
                this.closeFacilityModal();
            }
        });
    }

    /* Renders Quick Switcher pills on Page 2 */
    renderAreaSwitcherPills() {
        if (!this.areaSwitcherPills || !window.SMART_CITY_DATA) return;
        this.areaSwitcherPills.innerHTML = "";

        SMART_CITY_DATA.areas.forEach((area) => {
            const btn = document.createElement("button");
            btn.type = "button";
            const isActive = area.id === this.selectedAreaId;
            btn.className = `area-pill-btn ${isActive ? "active" : ""}`;
            btn.innerHTML = `
                <i class="fa-solid fa-location-dot"></i>
                <span>${area.name}</span>
            `;

            btn.addEventListener("click", () => {
                this.navigateToArea(area.id);
            });

            this.areaSwitcherPills.appendChild(btn);
        });
    }

    /* Renders Category Filter Tabs on Page 2 */
    renderCategoryTabs() {
        if (!this.categoryTabs || !window.SMART_CITY_DATA) return;
        const area = SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId);
        const facilities = area ? area.facilities : [];

        this.categoryTabs.innerHTML = "";

        SMART_CITY_DATA.categories.forEach(cat => {
            const btn = document.createElement("button");
            btn.type = "button";
            const isActive = this.selectedCategory === cat.id;
            btn.className = `cat-tab-btn ${isActive ? "active" : ""}`;

            // Calculate count in current area
            let count = 0;
            if (cat.id === "all") {
                count = facilities.length;
            } else {
                count = facilities.filter(f => f.category === cat.id).length;
            }

            btn.innerHTML = `
                <i class="fa-solid ${cat.icon}" style="${isActive ? '' : `color: ${cat.color}`}"></i>
                <span>${cat.label}</span>
                <span class="cat-tab-count">${count}</span>
            `;

            btn.addEventListener("click", () => {
                this.setCategory(cat.id);
            });

            this.categoryTabs.appendChild(btn);
        });
    }

    setCategory(catId) {
        this.selectedCategory = catId;
        this.renderCategoryTabs();
        this.renderFacilities();
    }

    /* Renders both the facility cards grid AND the interactive map for the selected area on Page 2 */
    renderFacilities() {
        if (!window.SMART_CITY_DATA) return;
        const area = SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId);
        if (!area) return;

        let filtered = [...area.facilities];

        // 1. Category Filter
        if (this.selectedCategory !== "all") {
            filtered = filtered.filter(item => item.category === this.selectedCategory);
        }

        // 2. Search Filter (by name, kannada, address, features, or landmark)
        if (this.searchQuery) {
            const q = this.searchQuery;
            filtered = filtered.filter(item => {
                const nameMatch = item.name.toLowerCase().includes(q);
                const kannadaMatch = item.kannadaName && item.kannadaName.toLowerCase().includes(q);
                const addressMatch = item.address.toLowerCase().includes(q);
                const landmarkMatch = item.landmark && item.landmark.toLowerCase().includes(q);
                const categoryMatch = item.category.toLowerCase().includes(q);
                const featureMatch = item.features && item.features.some(f => f.toLowerCase().includes(q));
                return nameMatch || kannadaMatch || addressMatch || landmarkMatch || categoryMatch || featureMatch;
            });
        }

        // 3. 24x7 / Open filter
        if (this.onlyOpenFilter) {
            filtered = filtered.filter(item => {
                const s = (item.status || "").toLowerCase();
                const b = (item.badge || "").toLowerCase();
                return s.includes("24/7") || s.includes("open now") || b.includes("24x7") || b.includes("24 hours") || b.includes("active");
            });
        }

        // Update count label
        if (this.facilitiesResultsCount) {
            this.facilitiesResultsCount.textContent = `Showing ${filtered.length} of ${area.facilities.length} Facilities in ${area.name}`;
        }

        // Update facilities map markers to sync with current filters
        this.updateFacilitiesMapMarkers(filtered);

        // Render or empty state
        if (filtered.length === 0) {
            if (this.facilitiesGrid) this.facilitiesGrid.innerHTML = "";
            if (this.emptyStateCard) this.emptyStateCard.classList.remove("hidden");
            return;
        }

        if (this.emptyStateCard) this.emptyStateCard.classList.add("hidden");
        if (!this.facilitiesGrid) return;
        this.facilitiesGrid.innerHTML = "";

        filtered.forEach(facility => {
            const catObj = SMART_CITY_DATA.categories.find(c => c.id === facility.category) || {
                icon: "fa-building",
                color: "#0284c7",
                label: "Facility"
            };

            const card = document.createElement("div");
            card.className = "facility-card";

            const is247 = facility.status && (facility.status.includes("24/7") || facility.status.includes("24 Hours") || facility.status.includes("Active"));

            card.innerHTML = `
                <div>
                    <div class="facility-header">
                        <div class="facility-cat-icon" style="background: ${catObj.color};">
                            <i class="fa-solid ${catObj.icon}"></i>
                        </div>
                        <div class="facility-titles">
                            <div class="facility-meta-pills">
                                <span class="facility-type-badge" style="background: ${catObj.color}15; color: ${catObj.color};">
                                    ${catObj.label.split("&")[0].trim()}
                                </span>
                                <span class="facility-status-pill ${is247 ? 'status-247' : 'status-open'}">
                                    <i class="fa-solid fa-circle-dot"></i> ${facility.status || 'Verified'}
                                </span>
                            </div>
                            <h4 class="facility-name">${facility.name}</h4>
                            <div class="facility-kannada">${facility.kannadaName || ''}</div>
                        </div>
                    </div>

                    <div class="facility-info-list" style="margin-top: 14px;">
                        <div class="facility-info-row">
                            <i class="fa-solid fa-location-dot"></i>
                            <div>
                                <span>${facility.address}</span>
                                ${facility.landmark ? `<br><span class="facility-landmark-tag"><i class="fa-solid fa-compass"></i> Near: ${facility.landmark}</span>` : ''}
                            </div>
                        </div>

                        <div class="facility-info-row">
                            <i class="fa-regular fa-clock"></i>
                            <span>${facility.timing}</span>
                        </div>

                        <div class="facility-info-row">
                            <i class="fa-solid fa-phone"></i>
                            <span>${facility.phone}</span>
                        </div>
                    </div>

                    ${facility.features && facility.features.length ? `
                        <div class="facility-tags-list">
                            ${facility.features.slice(0, 3).map(f => `<span class="feature-pill">${f}</span>`).join('')}
                            ${facility.features.length > 3 ? `<span class="feature-pill">+${facility.features.length - 3} more</span>` : ''}
                        </div>
                    ` : ''}
                </div>

                <div class="facility-actions">
                    <button type="button" class="btn-card-action btn-card-call" onclick="window.app.callFacility('${facility.phone}', '${facility.name.replace(/'/g, "\\'")}')">
                        <i class="fa-solid fa-phone"></i> Call Center
                    </button>
                    <button type="button" class="btn-card-action" onclick="window.app.showFacilityDetail('${facility.id}')">
                        <i class="fa-solid fa-circle-info"></i> View Details
                    </button>
                </div>
            `;

            this.facilitiesGrid.appendChild(card);
        });
    }

    /* Shows complete deep-dive modal for a facility */
    showFacilityDetail(facilityId) {
        if (!window.SMART_CITY_DATA) return;
        let foundFacility = null;
        let foundArea = null;

        for (const area of SMART_CITY_DATA.areas) {
            const fac = area.facilities.find(f => f.id === facilityId);
            if (fac) {
                foundFacility = fac;
                foundArea = area;
                break;
            }
        }

        if (!foundFacility || !this.modalBodyContent || !this.facilityModal) return;

        const catObj = SMART_CITY_DATA.categories.find(c => c.id === foundFacility.category) || {
            icon: "fa-building",
            color: "#0284c7",
            label: "Facility"
        };

        this.modalBodyContent.innerHTML = `
            <div class="modal-header-section">
                <div class="modal-cat-icon" style="background: ${catObj.color};">
                    <i class="fa-solid ${catObj.icon}"></i>
                </div>
                <div class="modal-title-group">
                    <div class="facility-meta-pills" style="margin-bottom: 6px;">
                        <span class="facility-type-badge" style="background: ${catObj.color}20; color: ${catObj.color};">
                            ${catObj.label}
                        </span>
                        <span class="area-type-tag">${foundArea.name} • PIN: ${foundArea.pincode}</span>
                        <span class="facility-status-pill ${foundFacility.status.includes('24/7') || foundFacility.status.includes('Active') ? 'status-247' : 'status-open'}">
                            ${foundFacility.status}
                        </span>
                    </div>
                    <h2>${foundFacility.name}</h2>
                    <div class="modal-kannada-title">${foundFacility.kannadaName || ''}</div>
                </div>
            </div>

            <div class="modal-details-grid">
                <div class="modal-detail-row">
                    <i class="fa-solid fa-map-location-dot"></i>
                    <div>
                        <strong>Exact Location & Landmark</strong>
                        <span>${foundFacility.address}</span>
                        ${foundFacility.landmark ? `<br><span style="color: var(--text-muted); font-size: 0.85rem;">Landmark: ${foundFacility.landmark}</span>` : ''}
                    </div>
                </div>

                <div class="modal-detail-row">
                    <i class="fa-solid fa-clock"></i>
                    <div>
                        <strong>Visiting / Operational Hours</strong>
                        <span>${foundFacility.timing}</span>
                    </div>
                </div>

                <div class="modal-detail-row">
                    <i class="fa-solid fa-phone-volume"></i>
                    <div>
                        <strong>Official Contact / Emergency Help</strong>
                        <span>${foundFacility.phone}</span>
                    </div>
                </div>

                <div class="modal-detail-row">
                    <i class="fa-solid fa-certificate"></i>
                    <div>
                        <strong>Category & Classification</strong>
                        <span>${foundFacility.badge} • Citizen Rating: ⭐ ${foundFacility.rating || '4.5'} / 5.0</span>
                    </div>
                </div>

                ${foundFacility.features && foundFacility.features.length ? `
                    <div class="modal-detail-row">
                        <i class="fa-solid fa-list-check"></i>
                        <div>
                            <strong>Key Services & Amenities Offered</strong>
                            <div class="facility-tags-list" style="margin-top: 8px;">
                                ${foundFacility.features.map(feat => `<span class="feature-pill"><i class="fa-solid fa-check" style="color: var(--accent-emerald); font-size: 0.75rem;"></i> ${feat}</span>`).join('')}
                            </div>
                        </div>
                    </div>
                ` : ''}
            </div>

            <div class="modal-actions-row">
                <button type="button" class="btn-primary" style="flex: 1;" onclick="window.app.getDirections('${foundFacility.name.replace(/'/g, "\\'")}', '${foundArea.name}')">
                    <i class="fa-solid fa-diamond-turn-right"></i> Get Directions to ${foundArea.name}
                </button>
                <button type="button" class="btn-secondary" style="flex: 1;" onclick="window.app.callFacility('${foundFacility.phone}', '${foundFacility.name.replace(/'/g, "\\'")}')">
                    <i class="fa-solid fa-phone"></i> Call ${foundFacility.phone.split('/')[0]}
                </button>
            </div>
        `;

        this.facilityModal.classList.remove("hidden");
    }

    closeFacilityModal() {
        if (this.facilityModal) {
            this.facilityModal.classList.add("hidden");
        }
    }

    /* Simulated Phone Call */
    callFacility(phoneNumber, facilityName) {
        const cleanNumber = phoneNumber.replace(/[^0-9+]/g, '');
        this.showToast(`Dialing ${facilityName} (${phoneNumber})...`, "info");
        window.location.href = `tel:${cleanNumber}`;
    }

    /* Google Maps Directions Navigation */
    getDirections(facilityName, areaName) {
        const query = encodeURIComponent(`${facilityName}, ${areaName}, Tumakuru, Karnataka`);
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
        this.showToast(`Opening Tumakuru navigation for ${facilityName}...`, "info");
        window.open(mapsUrl, "_blank");
    }

    /* ======================================================================
       PAGE 2: SINGLE LAYOUT, SITE PLANNING & SITE COST CALCULATOR
       ====================================================================== */
    setupLayoutAndBlueprintListeners() {
        const backToAreas = () => this.showAreasPage();
        ["layout-back-to-areas-btn", "layout-breadcrumb-back-btn", "layout-bottom-return-btn"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener("click", backToAreas);
        });

        const openFacilitiesBtn = document.getElementById("layout-open-facilities-btn");
        if (openFacilitiesBtn) {
            openFacilitiesBtn.addEventListener("click", () => {
                this.navigateToFacilities(this.selectedAreaId);
            });
        }

        const viewAllFacBtn = document.getElementById("layout-view-all-facilities-btn");
        if (viewAllFacBtn) {
            viewAllFacBtn.addEventListener("click", () => {
                this.navigateToFacilities(this.selectedAreaId);
            });
        }

        const facOpenLayoutBtn = document.getElementById("facilities-open-layout-btn");
        if (facOpenLayoutBtn) {
            facOpenLayoutBtn.addEventListener("click", () => {
                this.navigateToLayout(this.selectedAreaId);
            });
        }

        const logoutLayout = document.getElementById("logout-btn-layout");
        if (logoutLayout) logoutLayout.addEventListener("click", () => this.handleLogout());
        const logoutBlueprint = document.getElementById("logout-btn-blueprint");
        if (logoutBlueprint) logoutBlueprint.addEventListener("click", () => this.handleLogout());

        // Cost calculator live listeners
        ["calc-width", "calc-length", "calc-rate"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener("input", () => this.updateSiteCostCalculator());
        });

        const applyRateBtn = document.getElementById("apply-rate-to-layout-btn");
        if (applyRateBtn) {
            applyRateBtn.addEventListener("click", () => this.applySqFtRateToLayout());
        }

        document.querySelectorAll(".btn-preset").forEach(btn => {
            btn.addEventListener("click", () => {
                const w = btn.getAttribute("data-w");
                const l = btn.getAttribute("data-l");
                const wInput = document.getElementById("calc-width");
                const lInput = document.getElementById("calc-length");
                if (wInput) wInput.value = w;
                if (lInput) lInput.value = l;
                this.updateSiteCostCalculator();
            });
        });

        // Blueprint Back to Layout buttons
        const backToLayout = () => this.navigateToLayout(this.selectedAreaId);
        ["blueprint-back-to-layout-btn", "blueprint-breadcrumb-back-btn", "blueprint-bottom-return-btn", "blueprint-breadcrumb-layout"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener("click", backToLayout);
        });

        // Blueprint Mode Tabs
        const modeTabs = document.getElementById("blueprint-mode-tabs");
        if (modeTabs) {
            modeTabs.querySelectorAll(".btn-bp-mode").forEach(btn => {
                btn.addEventListener("click", () => {
                    this.blueprintMode = btn.getAttribute("data-mode") || "ground";
                    modeTabs.querySelectorAll(".btn-bp-mode").forEach(b => b.classList.remove("active"));
                    btn.classList.add("active");
                    this.refreshCurrentBlueprint();
                });
            });
        }

        // Blueprint Zoom Controls
        const updateZoom = (nextZoom) => {
            this.blueprintZoom = Math.min(1.6, Math.max(0.7, Math.round(nextZoom * 10) / 10));
            const frame = document.getElementById("blueprint-svg-container");
            const label = document.getElementById("bp-zoom-label");
            if (frame) frame.style.transform = `scale(${this.blueprintZoom})`;
            if (label) label.textContent = `${Math.round(this.blueprintZoom * 100)}%`;
        };
        const zoomIn = document.getElementById("bp-zoom-in");
        const zoomOut = document.getElementById("bp-zoom-out");
        const zoomReset = document.getElementById("bp-zoom-reset");
        if (zoomIn) zoomIn.addEventListener("click", () => updateZoom(this.blueprintZoom + 0.1));
        if (zoomOut) zoomOut.addEventListener("click", () => updateZoom(this.blueprintZoom - 0.1));
        if (zoomReset) zoomReset.addEventListener("click", () => updateZoom(1));

        // Print Blueprint
        const printBtn = document.getElementById("blueprint-print-btn");
        if (printBtn) {
            printBtn.addEventListener("click", () => window.print());
        }

        // Booking Page Listeners
        const backToBlueprint = () => {
            if (this.selectedSiteId) this.navigateToBlueprint(this.selectedSiteId);
            else this.navigateToLayout(this.selectedAreaId);
        };
        ["booking-back-to-blueprint-btn", "booking-breadcrumb-back-btn", "booking-cancel-btn", "booking-breadcrumb-blueprint"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener("click", backToBlueprint);
        });

        const bookingBreadcrumbLayout = document.getElementById("booking-breadcrumb-layout");
        if (bookingBreadcrumbLayout) {
            bookingBreadcrumbLayout.addEventListener("click", () => this.navigateToLayout(this.selectedAreaId));
        }

        const logoutBooking = document.getElementById("logout-btn-booking");
        if (logoutBooking) logoutBooking.addEventListener("click", () => this.handleLogout());

        const receiptBackBtn = document.getElementById("receipt-back-to-layout-btn");
        if (receiptBackBtn) {
            receiptBackBtn.addEventListener("click", () => this.navigateToLayout(this.selectedAreaId));
        }

        const receiptCancelBtn = document.getElementById("receipt-cancel-booking-btn");
        if (receiptCancelBtn) {
            receiptCancelBtn.addEventListener("click", () => this.handleCancelSiteBooking());
        }

        const bookingForm = document.getElementById("site-booking-form");
        if (bookingForm) {
            bookingForm.addEventListener("submit", (e) => {
                e.preventDefault();
                this.handleSiteBookingSubmit();
            });
        }
    }

    formatINR(amount) {
        return "₹" + Number(amount || 0).toLocaleString("en-IN");
    }

    formatCostWords(amount) {
        if (amount >= 10000000) {
            return `${(amount / 10000000).toFixed(2)} Crores`;
        }
        return `${(amount / 100000).toFixed(2)} Lakhs`;
    }

    navigateToLayout(areaId) {
        if (!window.SMART_CITY_DATA || !SMART_CITY_DATA.layouts) return;
        const areaIndex = SMART_CITY_DATA.areas.findIndex(a => a.id === areaId);
        if (areaIndex === -1) return;
        const area = SMART_CITY_DATA.areas[areaIndex];
        const layout = SMART_CITY_DATA.layouts[areaId];
        if (!layout) return;

        this.selectedAreaId = areaId;
        this.currentSpotlightIndex = areaIndex;

        // Update Header & Breadcrumb
        const setElText = (id, txt) => {
            const el = document.getElementById(id);
            if (el) el.textContent = txt;
        };
        setElText("layout-nav-title", layout.layoutName);
        setElText("layout-nav-kannada", layout.kannadaName);
        setElText("layout-nav-sub", `${area.name} (PIN ${area.pincode}) • Single Approved Layout`);
        setElText("layout-breadcrumb-area", area.name);
        setElText("layout-approval-badge", layout.approvalNo);
        setElText("layout-hero-title", layout.layoutName);
        setElText("layout-hero-kannada", layout.kannadaName);

        // Meta Pills
        const metaContainer = document.getElementById("layout-meta-pills");
        if (metaContainer) {
            metaContainer.innerHTML = `
                <span class="layout-meta-pill"><i class="fa-solid fa-maximize"></i> Total Extent: ${layout.totalExtent}</span>
                <span class="layout-meta-pill"><i class="fa-solid fa-road"></i> ${layout.roadWidth}</span>
                <span class="layout-meta-pill"><i class="fa-solid fa-tree"></i> ${layout.parkArea}</span>
                <span class="layout-meta-pill"><i class="fa-solid fa-indian-rupee-sign"></i> Base Rate: ${this.formatINR(layout.baseRatePerSqFt)} / sq. ft.</span>
            `;
        }

        // Highlights List
        const highlightsEl = document.getElementById("layout-highlights-list");
        if (highlightsEl) {
            highlightsEl.innerHTML = layout.planningHighlights
                .map(item => `<li><i class="fa-solid fa-circle-check"></i> <span>${item}</span></li>`)
                .join("");
        }

        // Initialize Calculator with first site or base rate
        const firstSite = layout.sites[0];
        const wInput = document.getElementById("calc-width");
        const lInput = document.getElementById("calc-length");
        const rInput = document.getElementById("calc-rate");
        if (wInput && firstSite) wInput.value = firstSite.width;
        if (lInput && firstSite) lInput.value = firstSite.length;
        if (rInput) rInput.value = layout.baseRatePerSqFt;
        this.updateSiteCostCalculator();

        // Render Master Site Planning Board (Only Layout Plan + Calculator)
        this.renderMasterPlanBoard(layout);
        this.renderLayoutAreaFacilities(area);

        this.showPage("layout");
        this.showToast(`Opened ${layout.layoutName}`, "info");
    }

    renderLayoutAreaFacilities(area) {
        const heading = document.getElementById("layout-fac-heading");
        const grid = document.getElementById("layout-fac-cat-grid");
        if (!grid || !window.SMART_CITY_DATA) return;

        if (heading) {
            heading.textContent = `Public Facilities in ${area.name} (${area.facilities.length} Verified)`;
        }

        const categories = SMART_CITY_DATA.categories.filter(c => c.id !== "all");
        grid.innerHTML = categories.map(cat => {
            const count = area.facilities.filter(f => f.category === cat.id).length;
            return `
                <button type="button" class="layout-fac-cat-pill" data-cat-id="${cat.id}">
                    <div class="layout-fac-cat-icon" style="background: ${cat.color};">
                        <i class="fa-solid ${cat.icon}"></i>
                    </div>
                    <div class="layout-fac-cat-info">
                        <strong>${cat.label}</strong>
                        <span>${count} ${count === 1 ? "Center" : "Centers"} in ${area.name}</span>
                    </div>
                </button>
            `;
        }).join("");

        grid.querySelectorAll(".layout-fac-cat-pill").forEach(pill => {
            pill.addEventListener("click", () => {
                const catId = pill.getAttribute("data-cat-id") || "all";
                this.navigateToFacilities(area.id, catId);
            });
        });
    }

    updateSiteCostCalculator() {
        const w = Math.max(0, Number(document.getElementById("calc-width")?.value || 0));
        const l = Math.max(0, Number(document.getElementById("calc-length")?.value || 0));
        const rate = Math.max(0, Number(document.getElementById("calc-rate")?.value || 0));

        const totalSqFt = w * l;
        const totalCost = totalSqFt * rate;

        const setEl = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setEl("calc-total-sqft", `${totalSqFt.toLocaleString("en-IN")} Sq. Ft.`);
        setEl("calc-dims-label", `${w} ft × ${l} ft`);
        setEl("calc-rate-display", `${this.formatINR(rate)}`);
        setEl("calc-total-cost", this.formatINR(totalCost));
        setEl("calc-cost-words", this.formatCostWords(totalCost));
    }

    applySqFtRateToLayout() {
        const rateInput = document.getElementById("calc-rate");
        const newRate = Math.max(100, Number(rateInput?.value || 0));
        if (!window.SMART_CITY_DATA || !SMART_CITY_DATA.layouts) return;
        const layout = SMART_CITY_DATA.layouts[this.selectedAreaId];
        if (!layout) return;

        layout.baseRatePerSqFt = newRate;
        layout.sites.forEach(site => {
            site.ratePerSqFt = newRate;
        });

        const metaContainer = document.getElementById("layout-meta-pills");
        if (metaContainer) {
            metaContainer.innerHTML = `
                <span class="layout-meta-pill"><i class="fa-solid fa-maximize"></i> Total Extent: ${layout.totalExtent}</span>
                <span class="layout-meta-pill"><i class="fa-solid fa-road"></i> ${layout.roadWidth}</span>
                <span class="layout-meta-pill"><i class="fa-solid fa-tree"></i> ${layout.parkArea}</span>
                <span class="layout-meta-pill"><i class="fa-solid fa-indian-rupee-sign"></i> Base Rate: ${this.formatINR(layout.baseRatePerSqFt)} / sq. ft.</span>
            `;
        }

        this.updateSiteCostCalculator();
        this.renderMasterPlanBoard(layout);
        this.showToast(`Applied ${this.formatINR(newRate)} / sq. ft. to all sites in ${layout.layoutName}!`, "success");
    }

    renderMasterPlanBoard(layout) {
        const board = document.getElementById("master-plan-board");
        if (!board) return;

        const row1 = layout.sites.slice(0, 4);
        const row2 = layout.sites.slice(4, 8);

        const availableCount = layout.sites.filter(s => s.status === "Available").length;
        const bookedCount = layout.sites.filter(s => s.status === "Booked").length;
        const reservedCount = layout.sites.filter(s => s.status === "Reserved").length;

        const buildTile = (site) => {
            const sqft = site.width * site.length;
            const totalCost = sqft * site.ratePerSqFt;
            const statusKey = (site.status || "Available").toLowerCase();
            return `
                <div class="plan-plot-tile status-${statusKey}" data-site-id="${site.id}" title="Click to open Site #${site.siteNo} Blueprint">
                    <div class="plot-tile-top">
                        <span class="plot-number-badge">Site #${site.siteNo}</span>
                        <span class="plot-status-pill ${statusKey}">${site.status}</span>
                    </div>
                    <div class="plot-dims">${site.width} ft &times; ${site.length} ft</div>
                    <div class="plot-sqft">${sqft.toLocaleString("en-IN")} Sq. Ft. &bull; ${this.formatINR(site.ratePerSqFt)}/sq.ft &bull; ${site.facing}</div>
                    <div class="plot-cost-line">${this.formatINR(totalCost)} (${this.formatCostWords(totalCost)})</div>
                    <div class="plot-blueprint-cta"><i class="fa-solid fa-compass-drafting"></i> Click for Blueprint &rarr;</div>
                </div>
            `;
        };

        board.innerHTML = `
            <div class="plan-compass-bar">
                <span><i class="fa-solid fa-compass"></i> NORTH &uarr; &bull; ${layout.layoutName} Master Site Plan</span>
                <div class="plan-status-summary">
                    <span class="status-count-pill available"><i class="fa-solid fa-circle-check"></i> Available: ${availableCount}</span>
                    <span class="status-count-pill booked"><i class="fa-solid fa-lock"></i> Booked: ${bookedCount}</span>
                    <span class="status-count-pill reserved"><i class="fa-solid fa-bookmark"></i> Reserved: ${reservedCount}</span>
                </div>
            </div>
            <div class="plan-park-strip">
                <i class="fa-solid fa-tree"></i> ${layout.parkArea} &amp; Civic Amenity Zone
            </div>
            <div class="plan-plots-row">
                ${row1.map(buildTile).join("")}
            </div>
            <div class="plan-road-strip">
                <i class="fa-solid fa-road"></i> ${layout.roadWidth} &mdash; Main Entry Boulevard
            </div>
            <div class="plan-plots-row">
                ${row2.map(buildTile).join("")}
            </div>
        `;

        board.querySelectorAll(".plan-plot-tile").forEach(tile => {
            tile.addEventListener("click", () => {
                const siteId = tile.getAttribute("data-site-id");
                this.navigateToBlueprint(siteId);
            });
        });
    }

    navigateToBlueprintFromMap(areaId, siteId) {
        this.selectedAreaId = areaId;
        this.navigateToBlueprint(siteId);
    }

    /* ======================================================================
       PAGE 3: SITE ARCHITECTURAL BLUEPRINT PAGE
       ====================================================================== */
    navigateToBlueprint(siteId) {
        if (!window.SMART_CITY_DATA || !SMART_CITY_DATA.layouts) return;
        const layout = SMART_CITY_DATA.layouts[this.selectedAreaId];
        if (!layout) return;
        const site = layout.sites.find(s => s.id === siteId);
        if (!site) return;

        this.selectedSiteId = siteId;
        this.blueprintZoom = 1;
        const frame = document.getElementById("blueprint-svg-container");
        const zoomLabel = document.getElementById("bp-zoom-label");
        if (frame) frame.style.transform = "scale(1)";
        if (zoomLabel) zoomLabel.textContent = "100%";

        const area = SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId);
        const setEl = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };
        setEl("blueprint-nav-title", `Site #${site.siteNo} Blueprint`);
        setEl("blueprint-nav-sub", `${layout.layoutName} • ${site.width}×${site.length} ft (${site.facing} Facing)`);
        setEl("blueprint-breadcrumb-layout", `${area ? area.name : ""} Layout`);
        setEl("blueprint-breadcrumb-site", `Site #${site.siteNo} Blueprint`);

        this.renderBlueprintSVG(site, layout);
        this.renderBlueprintSpecs(site, layout);

        this.showPage("blueprint");
        this.showToast(`Opened Blueprint for Site #${site.siteNo}`, "success");
    }

    refreshCurrentBlueprint() {
        const layout = SMART_CITY_DATA.layouts[this.selectedAreaId];
        if (!layout) return;
        const site = layout.sites.find(s => s.id === this.selectedSiteId);
        if (!site) return;
        this.renderBlueprintSVG(site, layout);
        this.renderBlueprintSpecs(site, layout);
    }

    getRoomSchedule(site) {
        const w = site.width;
        const l = site.length;
        const sb = site.setbacks;
        const buildW = Math.round((w - sb.left - sb.right) * 10) / 10;
        const buildL = Math.round((l - sb.front - sb.back) * 10) / 10;

        if (this.blueprintMode === "plot") {
            return [
                { name: "Total Plot Boundary", dims: `${w}' 0" × ${l}' 0"`, area: `${w * l} sq.ft` },
                { name: "Front Setback & Entry", dims: `${w}' 0" × ${sb.front}' 0"`, area: `${Math.round(w * sb.front)} sq.ft` },
                { name: "Rear Setback & Utility", dims: `${w}' 0" × ${sb.back}' 0"`, area: `${Math.round(w * sb.back)} sq.ft` },
                { name: "Side Setbacks (L + R)", dims: `${sb.left}' & ${sb.right}' × ${buildL}'`, area: `${Math.round((sb.left + sb.right) * buildL)} sq.ft` },
                { name: "Net Buildable Footprint", dims: `${buildW}' 0" × ${buildL}' 0"`, area: `${Math.round(buildW * buildL)} sq.ft` }
            ];
        }
        if (this.blueprintMode === "first") {
            return [
                { name: "Master Bedroom (Suite)", dims: `${Math.round(buildW * 0.55)}' × ${Math.round(buildL * 0.36)}'`, area: `${Math.round(buildW * 0.55 * buildL * 0.36)} sq.ft` },
                { name: "Family Lounge / Study", dims: `${Math.round(buildW * 0.45)}' × ${Math.round(buildL * 0.36)}'`, area: `${Math.round(buildW * 0.45 * buildL * 0.36)} sq.ft` },
                { name: "Bedroom 2 (Kids/Guest)", dims: `${Math.round(buildW * 0.55)}' × ${Math.round(buildL * 0.32)}'`, area: `${Math.round(buildW * 0.55 * buildL * 0.32)} sq.ft` },
                { name: "Attached Baths & Dress", dims: `6' 0" × 8' 0" (×2)`, area: `96 sq.ft` },
                { name: "Front Open Balcony", dims: `${buildW}' 0" × 6' 0"`, area: `${Math.round(buildW * 6)} sq.ft` }
            ];
        }
        return [
            { name: "Living & Drawing Hall", dims: `${Math.round(buildW * 0.6)}' × ${Math.round(buildL * 0.38)}'`, area: `${Math.round(buildW * 0.6 * buildL * 0.38)} sq.ft` },
            { name: "Car Parking / Portico", dims: `${Math.round(buildW * 0.4)}' × ${Math.round(buildL * 0.35)}'`, area: `${Math.round(buildW * 0.4 * buildL * 0.35)} sq.ft` },
            { name: "Kitchen & Dining", dims: `${Math.round(buildW * 0.5)}' × ${Math.round(buildL * 0.32)}'`, area: `${Math.round(buildW * 0.5 * buildL * 0.32)} sq.ft` },
            { name: "Ground Bedroom", dims: `${Math.round(buildW * 0.5)}' × ${Math.round(buildL * 0.32)}'`, area: `${Math.round(buildW * 0.5 * buildL * 0.32)} sq.ft` },
            { name: "Puja, Staircase & Bath", dims: `Standard Core`, area: `${Math.round(buildW * buildL * 0.16)} sq.ft` }
        ];
    }

    renderBlueprintSVG(site, layout) {
        const container = document.getElementById("blueprint-svg-container");
        if (!container) return;

        const w = site.width;
        const l = site.length;
        const sb = site.setbacks;
        const sqft = w * l;

        // SVG coordinate space: 760 x 520
        const svgW = 760;
        const svgH = 520;
        const padX = 110;
        const padY = 70;
        const availW = svgW - padX * 2;
        const availH = svgH - padY * 2;
        const scale = Math.min(availW / w, availH / l);

        const plotPxW = w * scale;
        const plotPxH = l * scale;
        const x0 = (svgW - plotPxW) / 2;
        const y0 = (svgH - plotPxH) / 2;

        const bX = x0 + sb.left * scale;
        const bY = y0 + sb.back * scale;
        const bW = (w - sb.left - sb.right) * scale;
        const bH = (l - sb.front - sb.back) * scale;

        let innerRoomsSvg = "";
        const modeTitle = this.blueprintMode === "plot"
            ? "PLOT & SETBACK PLAN"
            : this.blueprintMode === "first"
                ? "FIRST FLOOR ARCHITECTURAL PLAN"
                : "GROUND FLOOR ARCHITECTURAL PLAN";

        if (this.blueprintMode === "plot") {
            innerRoomsSvg = `
                <rect x="${bX}" y="${bY}" width="${bW}" height="${bH}" fill="rgba(56, 189, 248, 0.14)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6,4" />
                <text x="${bX + bW / 2}" y="${bY + bH / 2 - 10}" fill="#e0f2fe" font-size="14" font-weight="700" text-anchor="middle">BUILDABLE ENVELOPE</text>
                <text x="${bX + bW / 2}" y="${bY + bH / 2 + 12}" fill="#7dd3fc" font-size="12" text-anchor="middle">${(w - sb.left - sb.right).toFixed(1)} ft × ${(l - sb.front - sb.back).toFixed(1)} ft</text>
                <text x="${x0 + plotPxW / 2}" y="${y0 + plotPxH - (sb.front * scale) / 2 + 4}" fill="#fbbf24" font-size="11" font-weight="700" text-anchor="middle">Front Setback: ${sb.front} ft (Driveway &amp; Garden)</text>
                <text x="${x0 + plotPxW / 2}" y="${y0 + (sb.back * scale) / 2 + 4}" fill="#93c5fd" font-size="10" text-anchor="middle">Rear Setback: ${sb.back} ft</text>
            `;
        } else if (this.blueprintMode === "first") {
            const topH = bH * 0.42;
            const midH = bH * 0.40;
            const balH = bH * 0.18;
            const splitX = bW * 0.54;
            innerRoomsSvg = `
                <rect x="${bX}" y="${bY}" width="${bW}" height="${bH}" fill="rgba(14, 165, 233, 0.10)" stroke="#ffffff" stroke-width="2.5" />
                <!-- Master Bedroom -->
                <rect x="${bX}" y="${bY}" width="${splitX}" height="${topH}" fill="none" stroke="#bae6fd" stroke-width="1.5" />
                <text x="${bX + splitX / 2}" y="${bY + topH / 2}" fill="#ffffff" font-size="12" font-weight="700" text-anchor="middle">MASTER BEDROOM</text>
                <!-- Lounge -->
                <rect x="${bX + splitX}" y="${bY}" width="${bW - splitX}" height="${topH}" fill="none" stroke="#bae6fd" stroke-width="1.5" />
                <text x="${bX + splitX + (bW - splitX) / 2}" y="${bY + topH / 2}" fill="#ffffff" font-size="11" font-weight="700" text-anchor="middle">FAMILY LOUNGE</text>
                <!-- Bedroom 2 -->
                <rect x="${bX}" y="${bY + topH}" width="${splitX}" height="${midH}" fill="none" stroke="#bae6fd" stroke-width="1.5" />
                <text x="${bX + splitX / 2}" y="${bY + topH + midH / 2}" fill="#ffffff" font-size="12" font-weight="700" text-anchor="middle">BEDROOM 2</text>
                <!-- Staircase & Bath -->
                <rect x="${bX + splitX}" y="${bY + topH}" width="${bW - splitX}" height="${midH}" fill="none" stroke="#bae6fd" stroke-width="1.5" />
                <text x="${bX + splitX + (bW - splitX) / 2}" y="${bY + topH + midH / 2 - 6}" fill="#7dd3fc" font-size="11" font-weight="700" text-anchor="middle">STAIRCASE</text>
                <text x="${bX + splitX + (bW - splitX) / 2}" y="${bY + topH + midH / 2 + 10}" fill="#7dd3fc" font-size="10" text-anchor="middle">&amp; BATH</text>
                <!-- Front Balcony -->
                <rect x="${bX}" y="${bY + topH + midH}" width="${bW}" height="${balH}" fill="rgba(56, 189, 248, 0.18)" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4,3" />
                <text x="${bX + bW / 2}" y="${bY + topH + midH + balH / 2 + 4}" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="middle">OPEN BALCONY / SIT-OUT</text>
            `;
        } else {
            const topH = bH * 0.38;
            const botH = bH * 0.62;
            const splitTop = bW * 0.52;
            const splitBot = bW * 0.58;
            innerRoomsSvg = `
                <rect x="${bX}" y="${bY}" width="${bW}" height="${bH}" fill="rgba(14, 165, 233, 0.10)" stroke="#ffffff" stroke-width="2.5" />
                <!-- Kitchen & Dining -->
                <rect x="${bX}" y="${bY}" width="${splitTop}" height="${topH}" fill="none" stroke="#bae6fd" stroke-width="1.5" />
                <text x="${bX + splitTop / 2}" y="${bY + topH / 2}" fill="#ffffff" font-size="12" font-weight="700" text-anchor="middle">KITCHEN &amp; DINING</text>
                <!-- Ground Bedroom -->
                <rect x="${bX + splitTop}" y="${bY}" width="${bW - splitTop}" height="${topH}" fill="none" stroke="#bae6fd" stroke-width="1.5" />
                <text x="${bX + splitTop + (bW - splitTop) / 2}" y="${bY + topH / 2}" fill="#ffffff" font-size="11" font-weight="700" text-anchor="middle">BEDROOM 1</text>
                <!-- Living Hall -->
                <rect x="${bX}" y="${bY + topH}" width="${splitBot}" height="${botH}" fill="none" stroke="#bae6fd" stroke-width="1.5" />
                <text x="${bX + splitBot / 2}" y="${bY + topH + botH / 2 - 8}" fill="#ffffff" font-size="13" font-weight="700" text-anchor="middle">LIVING HALL</text>
                <text x="${bX + splitBot / 2}" y="${bY + topH + botH / 2 + 10}" fill="#7dd3fc" font-size="10" text-anchor="middle">+ Puja &amp; Staircase</text>
                <!-- Car Parking -->
                <rect x="${bX + splitBot}" y="${bY + topH}" width="${bW - splitBot}" height="${botH}" fill="rgba(251, 191, 36, 0.10)" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="5,3" />
                <text x="${bX + splitBot + (bW - splitBot) / 2}" y="${bY + topH + botH / 2}" fill="#fbbf24" font-size="11" font-weight="700" text-anchor="middle">CAR PARKING</text>
            `;
        }

        container.innerHTML = `
            <svg viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:auto; display:block; background:#0a2540; border-radius:10px; border:1px solid #1e4976;">
                <defs>
                    <pattern id="bpGridSmall" width="20" height="20" patternUnits="userSpaceOnUse">
                        <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" stroke-width="0.6"/>
                    </pattern>
                    <pattern id="bpGridLarge" width="100" height="100" patternUnits="userSpaceOnUse">
                        <rect width="100" height="100" fill="url(#bpGridSmall)"/>
                        <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(56,189,248,0.25)" stroke-width="1"/>
                    </pattern>
                </defs>
                <rect width="${svgW}" height="${svgH}" fill="url(#bpGridLarge)" />

                <!-- Outer Engineering Frame -->
                <rect x="14" y="14" width="${svgW - 28}" height="${svgH - 28}" fill="none" stroke="#38bdf8" stroke-width="1.5" />
                <text x="28" y="36" fill="#7dd3fc" font-size="12" font-weight="800" letter-spacing="1.2">${modeTitle} &bull; SITE #${site.siteNo}</text>
                <text x="${svgW - 28}" y="36" fill="#bae6fd" font-size="11" font-weight="700" text-anchor="end">${layout.layoutName.toUpperCase()}</text>

                <!-- North Compass -->
                <g transform="translate(${svgW - 55}, 75)">
                    <circle cx="0" cy="0" r="18" fill="none" stroke="#38bdf8" stroke-width="1.2" />
                    <polygon points="0,-13 5,4 0,0 -5,4" fill="#fbbf24" />
                    <text x="0" y="-22" fill="#fbbf24" font-size="10" font-weight="800" text-anchor="middle">N</text>
                </g>

                <!-- Plot Boundary -->
                <rect x="${x0}" y="${y0}" width="${plotPxW}" height="${plotPxH}" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="8,4" />

                <!-- Width Dimension Line (Top) -->
                <line x1="${x0}" y1="${y0 - 18}" x2="${x0 + plotPxW}" y2="${y0 - 18}" stroke="#38bdf8" stroke-width="1.2" />
                <line x1="${x0}" y1="${y0 - 24}" x2="${x0}" y2="${y0 - 12}" stroke="#38bdf8" stroke-width="1.2" />
                <line x1="${x0 + plotPxW}" y1="${y0 - 24}" x2="${x0 + plotPxW}" y2="${y0 - 12}" stroke="#38bdf8" stroke-width="1.2" />
                <text x="${x0 + plotPxW / 2}" y="${y0 - 24}" fill="#ffffff" font-size="12" font-weight="800" text-anchor="middle">WIDTH: ${w} ft</text>

                <!-- Length Dimension Line (Left) -->
                <line x1="${x0 - 22}" y1="${y0}" x2="${x0 - 22}" y2="${y0 + plotPxH}" stroke="#38bdf8" stroke-width="1.2" />
                <line x1="${x0 - 28}" y1="${y0}" x2="${x0 - 16}" y2="${y0}" stroke="#38bdf8" stroke-width="1.2" />
                <line x1="${x0 - 28}" y1="${y0 + plotPxH}" x2="${x0 - 16}" y2="${y0 + plotPxH}" stroke="#38bdf8" stroke-width="1.2" />
                <text x="${x0 - 32}" y="${y0 + plotPxH / 2}" fill="#ffffff" font-size="12" font-weight="800" text-anchor="middle" transform="rotate(-90, ${x0 - 32}, ${y0 + plotPxH / 2})">LENGTH: ${l} ft</text>

                <!-- Architectural Rooms / Envelope -->
                ${innerRoomsSvg}

                <!-- Front Road & Main Entry -->
                <rect x="${x0 - 20}" y="${y0 + plotPxH + 10}" width="${plotPxW + 40}" height="28" fill="rgba(148, 163, 184, 0.18)" stroke="#64748b" stroke-width="1" />
                <text x="${x0 + plotPxW / 2}" y="${y0 + plotPxH + 28}" fill="#e2e8f0" font-size="11" font-weight="700" text-anchor="middle">${site.roadWidth.toUpperCase()} (${site.facing.toUpperCase()} FACING ENTRY)</text>

                <!-- Footer Spec Bar -->
                <text x="28" y="${svgH - 24}" fill="#7dd3fc" font-size="11" font-weight="700">TOTAL AREA: ${sqft.toLocaleString("en-IN")} SQ. FT. | RATE: ${this.formatINR(site.ratePerSqFt)}/SQ.FT | SCALE: FIT TO SHEET</text>
            </svg>
        `;
    }

    renderBlueprintSpecs(site, layout) {
        const panel = document.getElementById("blueprint-specs-panel");
        if (!panel) return;

        const sqft = site.width * site.length;
        const totalCost = sqft * site.ratePerSqFt;
        const schedule = this.getRoomSchedule(site);
        const statusKey = (site.status || "Available").toLowerCase();
        const isBooked = statusKey === "booked";

        panel.innerHTML = `
            <div class="bp-spec-header">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span class="section-tag"><i class="fa-solid fa-file-contract"></i> Site #${site.siteNo} Specifications</span>
                    <span class="plot-status-pill ${statusKey}">${site.status}</span>
                </div>
                <h3 style="margin-top:8px;">${layout.layoutName}</h3>
                <p>${site.type} &bull; ${site.facing} Facing &bull; ${site.roadWidth} &bull; ${site.floors}</p>
            </div>

            <div class="bp-cost-highlight-box">
                <div class="cost-row"><span>Site Dimensions</span><strong>${site.width} ft &times; ${site.length} ft</strong></div>
                <div class="cost-row"><span>Total Plot Area</span><strong>${sqft.toLocaleString("en-IN")} Sq. Ft.</strong></div>
                <div class="cost-row"><span>1 Sq. Ft. Amount</span><strong>${this.formatINR(site.ratePerSqFt)} / sq. ft.</strong></div>
                <div class="cost-total">
                    <span>Total Site Cost</span>
                    <span>${this.formatINR(totalCost)} (${this.formatCostWords(totalCost)})</span>
                </div>
            </div>

            <div>
                <h4 style="font-size:0.95rem; font-weight:800; margin-bottom:10px; color:var(--text-primary);">
                    <i class="fa-solid fa-ruler-combined"></i> Room &amp; Area Schedule
                </h4>
                <table class="bp-room-schedule">
                    <thead>
                        <tr>
                            <th>Space / Zone</th>
                            <th>Dimensions</th>
                            <th>Area</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${schedule.map(r => `
                            <tr>
                                <td><strong>${r.name}</strong></td>
                                <td>${r.dims}</td>
                                <td>${r.area}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>

            <div class="bp-booking-cta-box">
                ${isBooked ? `
                    <button type="button" class="btn-proceed-booking" id="bp-view-booking-btn" style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);">
                        <i class="fa-solid fa-file-invoice"></i>
                        <span>View Booking Details &amp; Cancel Option &rarr;</span>
                    </button>
                ` : `
                    <button type="button" class="btn-proceed-booking" id="bp-proceed-booking-btn">
                        <i class="fa-solid fa-calendar-check"></i>
                        <span>Book / Reserve Site #${site.siteNo} on Next Page &rarr;</span>
                    </button>
                `}
            </div>
        `;

        const proceedBtn = document.getElementById("bp-proceed-booking-btn");
        if (proceedBtn) {
            proceedBtn.addEventListener("click", () => this.navigateToBooking(site.id));
        }
        const viewBookingBtn = document.getElementById("bp-view-booking-btn");
        if (viewBookingBtn) {
            viewBookingBtn.addEventListener("click", () => this.navigateToBooking(site.id));
        }
    }

    /* ======================================================================
       PAGE 4: SITE BOOKING & RESERVATION PAGE
       ====================================================================== */
    navigateToBooking(siteId) {
        if (!window.SMART_CITY_DATA || !SMART_CITY_DATA.layouts) return;
        const layout = SMART_CITY_DATA.layouts[this.selectedAreaId];
        if (!layout) return;
        const site = layout.sites.find(s => s.id === siteId);
        if (!site) return;

        this.selectedSiteId = siteId;
        const area = SMART_CITY_DATA.areas.find(a => a.id === this.selectedAreaId);
        const sqft = site.width * site.length;
        const totalCost = sqft * site.ratePerSqFt;

        const setEl = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };
        setEl("booking-nav-title", `Site #${site.siteNo} Booking`);
        setEl("booking-nav-sub", `${layout.layoutName} • ${site.width}×${site.length} ft`);
        setEl("booking-breadcrumb-layout", `${area ? area.name : ""} Layout`);
        setEl("booking-breadcrumb-blueprint", `Site #${site.siteNo} Blueprint`);
        setEl("booking-breadcrumb-site", `Book Site #${site.siteNo}`);
        setEl("booking-form-heading", `Book or Reserve Site #${site.siteNo}`);

        // Reset form or show existing booking details if already Booked/Reserved
        const form = document.getElementById("site-booking-form");
        const receipt = document.getElementById("booking-receipt-card");
        const errBox = document.getElementById("booking-contact-error");
        if (errBox) {
            errBox.style.display = "none";
            errBox.textContent = "";
        }
        if (site.status === "Booked" || (site.status === "Reserved" && site.bookingDetails)) {
            if (form) form.classList.add("hidden");
            if (receipt) receipt.classList.remove("hidden");
            this.renderBookingReceipt(site, site.bookingDetails || {
                refId: `TUDA-${site.siteNo}-ALLOT`,
                applicant: "Registered Allottee",
                phone: "On Record",
                email: "On Record",
                paymentMode: "TUDA Allotment"
            });
        } else {
            if (form) {
                form.reset();
                form.classList.remove("hidden");
            }
            if (receipt) receipt.classList.add("hidden");
        }

        // Render summary sidebar
        const summaryPanel = document.getElementById("booking-summary-panel");
        if (summaryPanel) {
            const statusKey = (site.status || "Available").toLowerCase();
            summaryPanel.innerHTML = `
                <div class="bp-spec-header">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <span class="section-tag"><i class="fa-solid fa-receipt"></i> Booking Summary</span>
                        <span class="plot-status-pill ${statusKey}">${site.status}</span>
                    </div>
                    <h3 style="margin-top:8px;">Site #${site.siteNo} &bull; ${layout.layoutName}</h3>
                    <p>${site.type} &bull; ${site.facing} Facing &bull; ${site.roadWidth}</p>
                </div>
                <div class="bp-cost-highlight-box">
                    <div class="cost-row"><span>Width &times; Length</span><strong>${site.width} ft &times; ${site.length} ft</strong></div>
                    <div class="cost-row"><span>Total Plot Area</span><strong>${sqft.toLocaleString("en-IN")} Sq. Ft.</strong></div>
                    <div class="cost-row"><span>1 Sq. Ft. Amount</span><strong>${this.formatINR(site.ratePerSqFt)} / sq. ft.</strong></div>
                    <div class="cost-total">
                        <span>Total Site Cost</span>
                        <span>${this.formatINR(totalCost)} (${this.formatCostWords(totalCost)})</span>
                    </div>
                </div>
                <div style="font-size:0.84rem; color:var(--text-secondary); line-height:1.5;">
                    <i class="fa-solid fa-shield-halved" style="color:var(--primary);"></i>
                    Approved under <strong>${layout.approvalNo}</strong>. Booking or reserving updates the site status immediately on the layout plan.
                </div>
            `;
        }

        this.showPage("booking");
    }

    handleSiteBookingSubmit() {
        const layout = SMART_CITY_DATA.layouts[this.selectedAreaId];
        if (!layout) return;
        const site = layout.sites.find(s => s.id === this.selectedSiteId);
        if (!site) return;

        const bookingType = document.querySelector('input[name="bookingType"]:checked')?.value || "Booked";
        const applicant = document.getElementById("booking-applicant-name")?.value.trim() || "Citizen";
        const phone = document.getElementById("booking-phone")?.value.trim() || "N/A";
        const email = document.getElementById("booking-email")?.value.trim() || "N/A";
        const paymentMode = document.getElementById("booking-payment-mode")?.value || "UPI";

        const normPhone = phone.replace(/[^0-9+]/g, "").toLowerCase();
        const normEmail = email.toLowerCase();
        const errBox = document.getElementById("booking-contact-error");

        const phoneBlocked = normPhone && this.cancelledPhones.has(normPhone);
        const emailBlocked = normEmail && this.cancelledEmails.has(normEmail);

        if (phoneBlocked || emailBlocked) {
            const blockedParts = [];
            if (phoneBlocked) blockedParts.push("Mobile Number");
            if (emailBlocked) blockedParts.push("Email Address");
            const msg = `Booking not allowed: This ${blockedParts.join(" and ")} was used in a cancelled booking and cannot be used for the next site booking.`;
            if (errBox) {
                errBox.textContent = msg;
                errBox.style.display = "block";
            }
            this.showToast(msg, "error");
            return;
        }

        if (errBox) {
            errBox.style.display = "none";
            errBox.textContent = "";
        }

        site.status = bookingType;
        const refId = `TUDA-${site.siteNo}-${Math.floor(1000 + Math.random() * 9000)}`;
        site.bookingDetails = { refId, applicant, phone, email, paymentMode, status: bookingType };

        const form = document.getElementById("site-booking-form");
        const receipt = document.getElementById("booking-receipt-card");

        if (form) form.classList.add("hidden");
        if (receipt) receipt.classList.remove("hidden");
        this.renderBookingReceipt(site, site.bookingDetails);

        const summaryBadge = document.querySelector("#booking-summary-panel .plot-status-pill");
        if (summaryBadge) {
            summaryBadge.className = `plot-status-pill ${site.status.toLowerCase()}`;
            summaryBadge.textContent = site.status;
        }

        this.showToast(`Site #${site.siteNo} marked as ${site.status}!`, "success");
    }

    renderBookingReceipt(site, details) {
        const sqft = site.width * site.length;
        const totalCost = sqft * site.ratePerSqFt;
        const receiptTitle = document.getElementById("receipt-title");
        const receiptDetails = document.getElementById("receipt-details");

        if (receiptTitle) {
            receiptTitle.textContent = site.status === "Reserved"
                ? `Site #${site.siteNo} Reserved Successfully!`
                : `Site #${site.siteNo} Booking Confirmed!`;
        }
        if (receiptDetails) {
            receiptDetails.innerHTML = `
                <div><span>Reference ID</span><br><strong>${details.refId}</strong></div>
                <div><span>Site Status</span><br><strong>${site.status}</strong></div>
                <div><span>Name</span><br><strong>${details.applicant}</strong></div>
                <div><span>Contact</span><br><strong>${details.phone}</strong></div>
                <div><span>Dimensions</span><br><strong>${site.width} ft &times; ${site.length} ft (${sqft} sq.ft)</strong></div>
                <div><span>Total Site Cost</span><br><strong>${this.formatINR(totalCost)}</strong></div>
                <div><span>Payment Mode</span><br><strong>${details.paymentMode}</strong></div>
                <div><span>Email</span><br><strong>${details.email}</strong></div>
            `;
        }
    }

    handleCancelSiteBooking() {
        const layout = SMART_CITY_DATA.layouts[this.selectedAreaId];
        if (!layout) return;
        const site = layout.sites.find(s => s.id === this.selectedSiteId);
        if (!site) return;

        if (site.bookingDetails) {
            const normPhone = (site.bookingDetails.phone || "").replace(/[^0-9+]/g, "").toLowerCase();
            const normEmail = (site.bookingDetails.email || "").trim().toLowerCase();
            if (normPhone && normPhone !== "n/a" && normPhone !== "onrecord") {
                this.cancelledPhones.add(normPhone);
                SafeStorage.setItem("cancelled_booking_phones", JSON.stringify([...this.cancelledPhones]));
            }
            if (normEmail && normEmail !== "n/a" && normEmail !== "on record") {
                this.cancelledEmails.add(normEmail);
                SafeStorage.setItem("cancelled_booking_emails", JSON.stringify([...this.cancelledEmails]));
            }
        }

        site.status = "Available";
        delete site.bookingDetails;

        const form = document.getElementById("site-booking-form");
        const receipt = document.getElementById("booking-receipt-card");
        if (receipt) receipt.classList.add("hidden");
        if (form) {
            form.reset();
            form.classList.remove("hidden");
        }

        const summaryBadge = document.querySelector("#booking-summary-panel .plot-status-pill");
        if (summaryBadge) {
            summaryBadge.className = "plot-status-pill available";
            summaryBadge.textContent = "Available";
        }

        this.showToast(`Booking cancelled! Site #${site.siteNo} is now Available.`, "info");
    }

    /* Toast Notification Utility */
    showToast(message, type = "info", duration = 3800) {
        const container = document.getElementById("toast-container");
        if (!container) return;

        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;

        let icon = "fa-circle-info";
        if (type === "success") icon = "fa-circle-check";
        if (type === "error") icon = "fa-circle-exclamation";

        toast.innerHTML = `
            <i class="fa-solid ${icon}"></i>
            <span>${message}</span>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = "toastSlideIn 0.3s ease reverse forwards";
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, duration);
    }
}

// Global Application Instance with safe ready check
function startApp() {
    if (!window.app) {
        window.app = new SmartCityApp();
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startApp);
} else {
    startApp();
}
