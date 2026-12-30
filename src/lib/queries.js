// ── Auth ──────────────────────────────────────────────
export const LOGIN = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      refreshToken
      user { id name email role avatarUrl tenant { id name } }
    }
  }
`;

export const ME = `
  query Me {
    me { id name email role avatarUrl phone city tenant { id name } }
  }
`;

export const LOGOUT = `
  mutation Logout($refreshToken: String!) {
    logout(refreshToken: $refreshToken) { success message }
  }
`;

// ── Dashboard ─────────────────────────────────────────
export const DASHBOARD_STATS = `
  query DashboardStats {
    dashboardStats {
      totalProperties
      activeUsers
      monthlyRevenuePaise
      pendingReviews
      franchiseCount
      newLeads
    }
  }
`;

export const MONTHLY_METRICS = `
  query MonthlyMetrics($months: Int) {
    monthlyMetrics(months: $months) {
      month
      revenuePaise
      leads
      propertiesListed
    }
  }
`;

export const PROPERTY_TYPE_BREAKDOWN = `
  query PropertyTypeBreakdown {
    propertyTypeBreakdown {
      propertyType
      count
      percentage
    }
  }
`;

export const RECENT_PROPERTIES = `
  query RecentProperties($pagination: PaginationInput) {
    properties(pagination: $pagination, sort: { field: CREATED_AT, direction: DESC }) {
      items {
        id
        title
        city
        propertyType
        priceDisplay
        viewCount
        leadCount
        status
      }
    }
  }
`;

export const RECENT_LEADS = `
  query RecentLeads($pagination: PaginationInput) {
    leads(pagination: $pagination) {
      items {
        id
        contactName
        status
        createdAt
        property { title }
      }
    }
  }
`;

// ── Properties ────────────────────────────────────────
export const PROPERTIES_LIST = `
  query PropertiesList($filter: PropertyFilterInput, $pagination: PaginationInput) {
    properties(filter: $filter, pagination: $pagination, sort: { field: CREATED_AT, direction: DESC }) {
      items {
        id title city propertyType listingType bhk priceDisplay pricePaise
        builderName reraNumber status isFeatured isVerified viewCount leadCount
        source submitterName submitterPhone submitterEmail
        brokerage { enabled type percent fixedPaise label }
        tenant { name }
      }
      pageInfo { totalCount page pageSize hasNextPage }
    }
  }
`;

export const PROPERTY_COUNT_BY_STATUS = `
  query PropertyCountByStatus($status: PropertyStatusEnum) {
    properties(filter: { status: $status }, pagination: { page: 1, pageSize: 1 }) {
      pageInfo { totalCount }
    }
  }
`;

export const UPDATE_PROPERTY = `
  mutation UpdateProperty($id: ID!, $input: PropertyInput!) {
    updateProperty(id: $id, input: $input) { id }
  }
`;

export const SET_PROPERTY_STATUS = `
  mutation SetPropertyStatus($id: ID!, $status: PropertyStatusEnum!, $reason: String) {
    setPropertyStatus(id: $id, status: $status, reason: $reason) { id status }
  }
`;

export const SET_PROPERTY_FEATURED = `
  mutation SetPropertyFeatured($id: ID!, $isFeatured: Boolean!) {
    setPropertyFeatured(id: $id, isFeatured: $isFeatured) { id isFeatured }
  }
`;

export const DELETE_PROPERTY = `
  mutation DeleteProperty($id: ID!) {
    deleteProperty(id: $id) { success message }
  }
`;

// ── Leads ─────────────────────────────────────────────
export const LEADS_LIST = `
  query LeadsList($filter: LeadFilterInput, $pagination: PaginationInput) {
    leads(filter: $filter, pagination: $pagination) {
      items {
        id contactName contactEmail contactPhone budgetLabel city source status createdAt
        property { title }
        assignedAgent { name }
      }
      pageInfo { totalCount page pageSize }
    }
  }
`;

export const LEAD_STATS = `
  query LeadStats {
    leadStats { total new contacted followUp converted lost }
  }
`;

export const UPDATE_LEAD_STATUS = `
  mutation UpdateLeadStatus($id: ID!, $status: LeadStatus!, $note: String) {
    updateLeadStatus(id: $id, status: $status, note: $note) { id status }
  }
`;

export const DELETE_LEAD = `
  mutation DeleteLead($id: ID!) {
    deleteLead(id: $id) { success message }
  }
`;

// ── Reviews ───────────────────────────────────────────
export const REVIEWS_LIST = `
  query ReviewsList($filter: ReviewFilterInput, $pagination: PaginationInput) {
    reviews(filter: $filter, pagination: $pagination) {
      items {
        id rating body status createdAt
        user { name }
        property { title }
      }
      pageInfo { totalCount }
    }
  }
`;

export const MODERATE_REVIEW = `
  mutation ModerateReview($id: ID!, $status: ReviewStatus!) {
    moderateReview(id: $id, status: $status) { id status }
  }
`;

export const DELETE_REVIEW = `
  mutation DeleteReview($id: ID!) {
    deleteReview(id: $id) { success message }
  }
`;

// ── Users ─────────────────────────────────────────────
export const USERS_LIST = `
  query UsersList($pagination: PaginationInput, $search: String, $role: UserRole, $status: String, $tenantId: ID) {
    users(pagination: $pagination, search: $search, role: $role, status: $status, tenantId: $tenantId) {
      items {
        id name email phone city role isActive createdAt
        tenant { name }
        branch { id name }
        customRole { id name }
      }
      pageInfo { totalCount }
    }
  }
`;

export const SET_USER_STATUS = `
  mutation SetUserStatus($userId: ID!, $isActive: Boolean!) {
    setUserStatus(userId: $userId, isActive: $isActive) { id isActive }
  }
`;

// ── Franchises (Tenants) ──────────────────────────────
export const TENANTS_LIST = `
  query TenantsList($pagination: PaginationInput, $search: String, $status: TenantStatus) {
    tenants(pagination: $pagination, search: $search, status: $status) {
      items {
        id name billingEmail phone gstin city status
        createdAt suspensionReason
        plan { name commissionPercent }
        effectiveCommissionRate
        listingCount activeLeadCount staffCount monthlyRevenuePaise ownerCount
      }
      pageInfo { totalCount }
    }
  }
`;

export const PLANS_LIST = `
  query PlansList {
    plans { id code name priceMonthlyPaise maxListings maxStaffSeats commissionPercent }
  }
`;

export const CREATE_TENANT = `
  mutation CreateTenant($input: CreateTenantInput!) {
    createTenant(input: $input) { id name }
  }
`;

export const UPDATE_TENANT = `
  mutation UpdateTenant($id: ID!, $input: UpdateTenantInput!) {
    updateTenant(id: $id, input: $input) { id }
  }
`;

export const SUSPEND_TENANT = `
  mutation SuspendTenant($id: ID!, $reason: String!) {
    suspendTenant(id: $id, reason: $reason) { id status }
  }
`;

export const REACTIVATE_TENANT = `
  mutation ReactivateTenant($id: ID!) {
    reactivateTenant(id: $id) { id status }
  }
`;

// ── Reports ───────────────────────────────────────────
export const CITY_METRICS = `
  query CityMetrics {
    cityMetrics { city listings leads revenuePaise }
  }
`;

export const REVENUE_BREAKDOWN = `
  query RevenueBreakdown {
    revenueBreakdown { subscriptionRevenuePaise commissionRevenuePaise totalRevenuePaise }
  }
`;

// ── Profile / Security ────────────────────────────────
export const UPDATE_PROFILE = `
  mutation UpdateProfile($name: String, $phone: String, $city: String) {
    updateProfile(name: $name, phone: $phone, city: $city) { id name phone city }
  }
`;

export const CHANGE_PASSWORD = `
  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) { success message }
  }
`;

// ── Projects / Inventory ──────────────────────────────
export const PROJECTS_LIST = `
  query ProjectsList($tenantId: ID, $filter: ProjectFilterInput, $pagination: PaginationInput) {
    projects(tenantId: $tenantId, filter: $filter, pagination: $pagination) {
      items {
        id code name city locality status constructionStage constructionProgressPct
        isPublished unitCount availableUnitCount soldUnitCount towerCount
        startDate expectedCompletionDate reraNumber createdAt
        manager { id name }
        tenant { id name }
        branch { id name }
      }
      pageInfo { totalCount }
    }
  }
`;

export const CREATE_PROJECT = `
  mutation CreateProject($tenantId: ID, $input: ProjectInput!) {
    createProject(tenantId: $tenantId, input: $input) { id name code }
  }
`;

export const UPDATE_PROJECT = `
  mutation UpdateProject($id: ID!, $input: ProjectUpdateInput!) {
    updateProject(id: $id, input: $input) { id }
  }
`;

export const SET_PROJECT_STATUS = `
  mutation SetProjectStatus($id: ID!, $status: ProjectStatus!) {
    setProjectStatus(id: $id, status: $status) { id status }
  }
`;

export const SET_PROJECT_CONSTRUCTION_STAGE = `
  mutation SetProjectConstructionStage($id: ID!, $stage: ConstructionStage!, $progressPct: Int) {
    setProjectConstructionStage(id: $id, stage: $stage, progressPct: $progressPct) { id constructionStage constructionProgressPct }
  }
`;

export const PUBLISH_PROJECT = `
  mutation PublishProject($id: ID!, $isPublished: Boolean!) {
    publishProject(id: $id, isPublished: $isPublished) { id isPublished }
  }
`;

export const DELETE_PROJECT = `
  mutation DeleteProject($id: ID!) {
    deleteProject(id: $id) { success message }
  }
`;

export const PROJECT_DETAIL = `
  query ProjectDetail($id: ID!) {
    project(id: $id) {
      id code name description status
      city locality addressLine state pincode latitude longitude
      startDate expectedCompletionDate
      reraNumber reraAuthority reraRegisteredOn reraValidUntil reraUrl
      constructionStage constructionProgressPct isPublished
      unitCount availableUnitCount soldUnitCount towerCount
      amenities specifications masterPlanUrl
      tenant { id name }
      branch { id name code }
      manager { id name email phone }
      dashboard {
        towerCount wingCount floorCount unitCount
        statusBreakdown { status count valuePaise }
        totalValuePaise soldValuePaise availableValuePaise salesProgressPct
        daysToCompletion isDelayed imageCount videoCount documentCount
        towers { id name code status wingCount floorCount unitCount availableCount soldCount }
      }
      towers {
        id name code status totalFloors specifications sortOrder unitCount wingCount floorCount
        wings { id name code sortOrder floorCount unitCount }
        allFloors {
          id floorNumber label sortOrder unitCount
          wing { id name }
          units { id unitNo unitType areaSqft carpetAreaSqft superBuiltupSqft facing priceDisplay pricePaise plcPaise parkingCount status propertyType }
        }
      }
    }
  }
`;

export const PROJECT_MEDIA = `
  query ProjectMedia($id: ID!) {
    project(id: $id) {
      id isPublished masterPlanUrl
      images { id url altText isCover isUploaded isPublic mimeType sizeBytes originalName sortOrder }
      videos { id url title isUploaded isPublic mimeType sizeBytes originalName sortOrder }
      documents { id url label docType isUploaded isPublic mimeType sizeBytes originalName createdAt }
    }
  }
`;

export const UPDATE_PROJECT_IMAGE = `mutation($id: ID!, $altText: String, $isPublic: Boolean) { updateProjectImage(id: $id, altText: $altText, isPublic: $isPublic) { id } }`;
export const SET_PROJECT_COVER_IMAGE = `mutation($id: ID!) { setProjectCoverImage(id: $id) { id } }`;
export const REORDER_PROJECT_IMAGES = `mutation($projectId: ID!, $imageIds: [ID!]!) { reorderProjectImages(projectId: $projectId, imageIds: $imageIds) { id } }`;
export const REMOVE_PROJECT_IMAGE = `mutation($id: ID!) { removeProjectImage(id: $id) { success } }`;
export const UPDATE_PROJECT_VIDEO = `mutation($id: ID!, $title: String, $isPublic: Boolean) { updateProjectVideo(id: $id, title: $title, isPublic: $isPublic) { id } }`;
export const REMOVE_PROJECT_VIDEO = `mutation($id: ID!) { removeProjectVideo(id: $id) { success } }`;
export const UPDATE_PROJECT_DOCUMENT = `mutation($id: ID!, $label: String, $docType: ProjectDocType, $isPublic: Boolean) { updateProjectDocument(id: $id, label: $label, docType: $docType, isPublic: $isPublic) { id } }`;
export const REMOVE_PROJECT_DOCUMENT = `mutation($id: ID!) { removeProjectDocument(id: $id) { success } }`;
export const ADD_PROJECT_VIDEO_LINK = `mutation($projectId: ID!, $urls: [String!]!, $titles: [String!]) { addProjectVideos(projectId: $projectId, urls: $urls, titles: $titles) { id } }`;
export const ADD_PROJECT_DOCUMENT_LINK = `mutation($projectId: ID!, $urls: [String!]!, $labels: [String!]!, $docType: ProjectDocType) { addProjectDocuments(projectId: $projectId, urls: $urls, labels: $labels, docType: $docType) { id } }`;

export const CREATE_TOWER = `
  mutation CreateTower($projectId: ID!, $input: TowerInput!) {
    createTower(projectId: $projectId, input: $input) { id name }
  }
`;
export const UPDATE_TOWER = `mutation($id: ID!, $input: TowerUpdateInput!) { updateTower(id: $id, input: $input) { id } }`;
export const DELETE_TOWER = `mutation($id: ID!) { deleteTower(id: $id) { success message } }`;

export const CREATE_WING = `
  mutation CreateWing($towerId: ID!, $input: WingInput!) {
    createWing(towerId: $towerId, input: $input) { id name }
  }
`;
export const UPDATE_WING = `mutation($id: ID!, $input: WingUpdateInput!) { updateWing(id: $id, input: $input) { id } }`;
export const DELETE_WING = `mutation($id: ID!) { deleteWing(id: $id) { success message } }`;

export const CREATE_FLOOR = `
  mutation CreateFloor($towerId: ID!, $input: FloorInput!) {
    createFloor(towerId: $towerId, input: $input) { id floorNumber }
  }
`;
export const CREATE_FLOORS = `mutation($towerId: ID!, $input: FloorRangeInput!) { createFloors(towerId: $towerId, input: $input) { id floorNumber } }`;
export const UPDATE_FLOOR = `mutation($id: ID!, $input: FloorUpdateInput!) { updateFloor(id: $id, input: $input) { id } }`;
export const DELETE_FLOOR = `mutation($id: ID!) { deleteFloor(id: $id) { success } }`;

const UNIT_CORE = `
  id unitNo projectId projectName towerId towerName wingId wingName floorNumber propertyType configuration
  carpetAreaSqft builtUpAreaSqft superBuiltupSqft facing description
  pricePaise plcPaise additionalChargesPaise totalPricePaise priceDisplay parkingCount status version statusChangedAt allowedTransitions
`;

export const CREATE_UNIT = `
  mutation CreateUnit($floorId: ID!, $input: UnitInput!) {
    createUnit(floorId: $floorId, input: $input) { id unitNo }
  }
`;

export const UPDATE_UNIT = `
  mutation UpdateUnit($id: ID!, $input: UnitUpdateInput!) {
    updateUnit(id: $id, input: $input) { id version }
  }
`;

// The ONLY way to change a unit's status — the backend validates, locks and records history.
export const SET_UNIT_STATUS = `
  mutation SetUnitStatus($id: ID!, $status: UnitStatusEnum!, $details: UnitStatusDetailsInput) {
    setUnitStatus(id: $id, status: $status, details: $details) { id status version }
  }
`;

export const DELETE_UNIT = `
  mutation DeleteUnit($id: ID!) {
    deleteUnit(id: $id) { success message }
  }
`;

export const BULK_CREATE_UNITS = `
  mutation BulkCreateUnits($input: BulkUnitsInput!) {
    bulkCreateUnits(input: $input) { created skipped skippedUnitNos }
  }
`;
export const REMOVE_UNIT_IMAGE = `mutation($id: ID!) { removeUnitImage(id: $id) { success } }`;
export const REMOVE_UNIT_DOCUMENT = `mutation($id: ID!) { removeUnitDocument(id: $id) { success } }`;

const SUMMARY = `total totalValuePaise availableValuePaise soldValuePaise byStatus { status count valuePaise }`;
export const INVENTORY_VIEW = `
  query InventoryView($projectId: ID!, $filter: UnitFilterInput) {
    inventoryView(projectId: $projectId, filter: $filter) {
      projectId projectName summary { ${SUMMARY} }
      towers { id name code summary { total }
        floors { id floorNumber label wingId wingName summary { total }
          units { id unitNo configuration status totalPricePaise priceDisplay superBuiltupSqft facing } } }
    }
  }
`;
export const INVENTORY_REPORT = `
  query InventoryReport($projectId: ID!, $towerId: ID) {
    inventoryReport(projectId: $projectId, towerId: $towerId) {
      generatedAt projectName summary { ${SUMMARY} }
      byTower { key label total available reserved booked sold blocked hold cancelled totalValuePaise availableValuePaise soldValuePaise soldPercent }
      byFloor { key label total available reserved booked sold blocked hold cancelled totalValuePaise availableValuePaise soldValuePaise soldPercent }
      byConfiguration { key label total available reserved booked sold blocked hold cancelled totalValuePaise availableValuePaise soldValuePaise soldPercent }
    }
  }
`;
export const UNITS_LIST = `
  query UnitsList($filter: UnitFilterInput, $pagination: PaginationInput) {
    units(filter: $filter, pagination: $pagination) {
      items { id unitNo towerName wingName floorNumber configuration propertyType superBuiltupSqft facing totalPricePaise status parkingCount }
      pageInfo { totalCount page pageSize hasNextPage }
    }
  }
`;
export const UNIT_DETAIL = `
  query UnitDetail($id: ID!) {
    unit(id: $id) {
      ${UNIT_CORE}
      activeHold { id kind status customerName customerPhone tokenAmountPaise expiresAt notes createdAt createdByName }
      statusHistory(limit: 100) { id fromStatus toStatus reason changedByName createdAt }
      priceHistory(limit: 50) { id oldPricePaise newPricePaise oldPlcPaise newPlcPaise oldAdditionalPaise newAdditionalPaise reason changedByName createdAt }
      images { id url altText isCover mimeType sizeBytes originalName }
      documents { id url label docType mimeType sizeBytes originalName createdAt }
    }
  }
`;

// ── Organization: Company, Branches, Roles & Permissions, Team ─────────
export const MY_ACCESS = `
  query MyAccess {
    myAccess { userId role tenantId permissions branchScope projectScope branchIds projectIds }
  }
`;

export const UPDATE_COMPANY_PROFILE = `
  mutation UpdateCompanyProfile($id: ID!, $input: UpdateTenantInput!) {
    updateTenant(id: $id, input: $input) { id }
  }
`;

export const COMPANY_PROFILE = `
  query CompanyProfile($id: ID!) {
    tenant(id: $id) {
      id name slug legalName billingEmail phone gstin pan website about establishedYear
      city logoUrl status suspensionReason settings
      addressLine state pincode reraNumber reraValidUntil
      contactPerson contactEmail contactPhone
      brandPrimaryColor brandSecondaryColor tagline
      plan { name }
    }
  }
`;

export const UPDATE_COMPANY_SETTINGS = `
  mutation UpdateCompanySettings($tenantId: ID, $settings: JSON!) {
    updateCompanySettings(tenantId: $tenantId, settings: $settings) { id settings }
  }
`;

export const SET_COMPANY_ACTIVE = `
  mutation SetCompanyActive($tenantId: ID!, $isActive: Boolean!, $reason: String) {
    setCompanyActive(tenantId: $tenantId, isActive: $isActive, reason: $reason) { id status }
  }
`;

export const BRANCHES_LIST = `
  query BranchesList($tenantId: ID) {
    branches(tenantId: $tenantId) {
      id name code addressLine city state pincode phone altPhone email
      isHeadOffice isActive staffCount projectCount
      manager { id name }
    }
  }
`;

export const CREATE_BRANCH = `
  mutation CreateBranch($tenantId: ID, $input: BranchInput!) {
    createBranch(tenantId: $tenantId, input: $input) { id name }
  }
`;

export const UPDATE_BRANCH = `
  mutation UpdateBranch($id: ID!, $input: BranchUpdateInput!) {
    updateBranch(id: $id, input: $input) { id }
  }
`;

export const SET_HEAD_OFFICE = `
  mutation SetHeadOffice($id: ID!) {
    setHeadOffice(id: $id) { id isHeadOffice }
  }
`;

export const SET_BRANCH_ACTIVE = `
  mutation SetBranchActive($id: ID!, $isActive: Boolean!) {
    setBranchActive(id: $id, isActive: $isActive) { id isActive }
  }
`;

export const SET_BRANCH_USERS = `
  mutation SetBranchUsers($branchId: ID!, $userIds: [ID!]!) {
    setBranchUsers(branchId: $branchId, userIds: $userIds) { id staffCount }
  }
`;

export const DELETE_BRANCH = `
  mutation DeleteBranch($id: ID!) {
    deleteBranch(id: $id) { success message }
  }
`;

export const ROLES_LIST = `
  query RolesList($tenantId: ID) {
    roles(tenantId: $tenantId) {
      id name description isSystem locked userCount branchScope projectScope
      permissions { code label category }
    }
  }
`;

export const PERMISSIONS_LIST = `
  query PermissionsList {
    permissions { id code label category module action }
  }
`;

export const CREATE_ROLE = `
  mutation CreateRole($tenantId: ID, $input: RoleInput!) {
    createRole(tenantId: $tenantId, input: $input) { id name }
  }
`;

export const UPDATE_ROLE = `
  mutation UpdateRole($id: ID!, $input: RoleUpdateInput!) {
    updateRole(id: $id, input: $input) { id }
  }
`;

export const SET_ROLE_PERMISSIONS = `
  mutation SetRolePermissions($roleId: ID!, $permissionCodes: [String!]!) {
    setRolePermissions(roleId: $roleId, permissionCodes: $permissionCodes) { id }
  }
`;

export const DELETE_ROLE = `
  mutation DeleteRole($id: ID!) {
    deleteRole(id: $id) { success message }
  }
`;

export const TEAM_MEMBERS = `
  query TeamMembers($tenantId: ID, $branchId: ID, $search: String, $status: String, $pagination: PaginationInput) {
    teamMembers(tenantId: $tenantId, branchId: $branchId, search: $search, status: $status, pagination: $pagination) {
      items {
        id name email phone city role isActive lastLoginAt createdAt
        customRole { id name }
        branch { id name }
        assignedBranches { id name }
        assignedProjectIds
      }
      pageInfo { totalCount }
    }
  }
`;

export const CREATE_TEAM_MEMBER = `
  mutation CreateTeamMember($tenantId: ID, $input: TeamMemberInput!) {
    createTeamMember(tenantId: $tenantId, input: $input) { inviteToken loginSlug user { id name email } }
  }
`;

export const UPDATE_TEAM_MEMBER = `
  mutation UpdateTeamMember($id: ID!, $input: TeamMemberUpdateInput!) {
    updateTeamMember(id: $id, input: $input) { id }
  }
`;

export const SET_TEAM_MEMBER_ACTIVE = `
  mutation SetTeamMemberActive($id: ID!, $isActive: Boolean!) {
    setTeamMemberActive(id: $id, isActive: $isActive) { id isActive }
  }
`;

export const SET_USER_ACCESS = `
  mutation SetUserAccess($userId: ID!, $input: UserAccessInput!) {
    setUserAccess(userId: $userId, input: $input) { id }
  }
`;

export const RESET_USER_PASSWORD = `
  mutation ResetUserPassword($userId: ID!) {
    resetUserPassword(userId: $userId) { success message resetToken expiresAt }
  }
`;

export const USER_ACTIVITY = `
  query UserActivity($userId: ID!, $pagination: PaginationInput) {
    userActivity(userId: $userId, pagination: $pagination) {
      items { id action actorName actorRole before after createdAt }
      pageInfo { totalCount hasNextPage }
    }
  }
`;

export const ASSIGN_USER_ORGANIZATION = `
  mutation AssignUserOrganization($userId: ID!, $roleId: ID, $branchId: ID) {
    assignUserOrganization(userId: $userId, roleId: $roleId, branchId: $branchId) { id }
  }
`;

// ── Admin User Management ─────────────────────────────
export const ADMIN_CREATE_USER = `
  mutation AdminCreateUser($input: AdminCreateUserInput!) {
    adminCreateUser(input: $input) { id name email role }
  }
`;

export const ADMIN_UPDATE_USER = `
  mutation AdminUpdateUser($id: ID!, $input: AdminUpdateUserInput!) {
    adminUpdateUser(id: $id, input: $input) { id name email role }
  }
`;

export const DELETE_USER = `
  mutation DeleteUser($id: ID!) {
    deleteUser(id: $id) { success message }
  }
`;

// ── Organization dashboard ────────────────────────────
export const COMPANY_INVENTORY = `
  query CompanyInventory {
    companyInventory {
      projectCount
      summary { ${'total'} byStatus { status count } }
      byProject { projectId name code total available reserved booked sold blocked hold cancelled totalValuePaise soldValuePaise }
    }
  }
`;
export const INVENTORY_ACTIVITY = `
  query InventoryActivity($limit: Int) {
    inventoryActivity(limit: $limit) { id unitId unitNo projectId projectName towerName fromStatus toStatus reason changedByName createdAt }
  }
`;

export const CREATE_PROPERTY = `
  mutation CreateProperty($input: PropertyInput!, $tenantId: ID) {
    createProperty(input: $input, tenantId: $tenantId) { id title status }
  }
`;
export const SUBMIT_PROPERTY = `
  mutation SubmitProperty($id: ID!) {
    submitPropertyForReview(id: $id) { id status }
  }
`;

// ── Personal sign-in links & invites ──────────────────
export const LOGIN_LINK_INFO = `query LoginLinkInfo($slug: String!) { loginLinkInfo(slug: $slug) { valid companyName memberName emailHint role } }`;
export const INVITE_INFO = `query InviteInfo($token: String!) { inviteInfo(token: $token) { valid companyName memberName emailHint loginSlug } }`;
export const ACCEPT_INVITE = `mutation AcceptInvite($token: String!, $password: String!) { resetPassword(token: $token, newPassword: $password) { success message } }`;
export const TEAM_LOGIN_LINK = `query TeamLoginLink($userId: ID!) { teamLoginLink(userId: $userId) { userId loginSlug enabled required rotatedAt } }`;
export const REGENERATE_LOGIN_LINK = `mutation RegenerateLoginLink($userId: ID!) { regenerateTeamLoginLink(userId: $userId) { userId loginSlug enabled required rotatedAt } }`;
export const SET_LOGIN_LINK_OPTIONS = `mutation SetLoginLinkOptions($userId: ID!, $enabled: Boolean, $required: Boolean) { setTeamLoginLinkOptions(userId: $userId, enabled: $enabled, required: $required) { userId loginSlug enabled required rotatedAt } }`;

// ── FAQs, default FAQs ────────────────────────────────
export const PROPERTY_FAQS = `query PropertyFaqs($id: ID!) { property(id: $id) { id title faqs(includeHidden: true) { id templateId question answer isDefault isCustomised isHidden sortOrder } } }`;
export const SAVE_PROPERTY_FAQ = `mutation SavePropertyFaq($propertyId: ID!, $input: PropertyFaqInput!) { savePropertyFaq(propertyId: $propertyId, input: $input) }`;
export const RESET_PROPERTY_FAQ = `mutation ResetPropertyFaq($propertyId: ID!, $templateId: ID!) { resetPropertyFaq(propertyId: $propertyId, templateId: $templateId) }`;
export const DELETE_PROPERTY_FAQ = `mutation DeletePropertyFaq($id: ID!) { deletePropertyFaq(id: $id) }`;
export const DEFAULT_FAQS = `query DefaultFaqs { defaultFaqs { id question answer sortOrder isActive } }`;
export const SAVE_DEFAULT_FAQ = `mutation SaveDefaultFaq($input: DefaultFaqInput!) { saveDefaultFaq(input: $input) { id } }`;
export const DELETE_DEFAULT_FAQ = `mutation DeleteDefaultFaq($id: ID!) { deleteDefaultFaq(id: $id) }`;
