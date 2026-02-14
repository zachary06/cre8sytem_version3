// ===================================
// GLOBAL VARIABLES & INITIALIZATION
// ===================================

// Custom Calendar Variables
let currentCalendarDate = new Date();
let selectedDate = null;

// Storage keys
const STORAGE_KEYS = {
    customers: 'cre8_customers',
    appointments: 'cre8_appointments',
    transactions: 'cre8_transactions',
    archive: 'cre8_archive',
    services: 'cre8_services'
};

// Global state
let currentEditCustomerId = null;
let currentEditServiceId = null;

// Filter calendar variables
let filterFromDate = new Date();
let filterToDate = new Date();

// Reports date range variables
let currentReportRange = 'today'; // 'today', 'week', 'month', 'custom'
let reportStartDate = null;
let reportEndDate = null;

// ===================================
// LOADING STATE FUNCTIONS
// ===================================

function showLoading(message = 'Processing...') {
    const overlay = document.getElementById('loadingOverlay');
    const messageEl = document.getElementById('loadingMessage');
    if (overlay && messageEl) {
        messageEl.textContent = message;
        overlay.style.display = 'flex';
    }
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// ===================================
// DATE UTILITY FUNCTIONS
// ===================================

// Get local date string in YYYY-MM-DD format without timezone conversion
function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// ===================================
// ICON SYSTEM OPTIMIZATION
// ===================================

// Centralized icon configuration
const ICON_CONFIG = {
    default: {
        width: '18',
        height: '18',
        'stroke-width': '2'
    },
    small: {
        width: '14',
        height: '14',
        'stroke-width': '2'
    },
    medium: {
        width: '18',
        height: '18',
        'stroke-width': '2'
    },
    large: {
        width: '24',
        height: '24',
        'stroke-width': '2'
    },
    xlarge: {
        width: '48',
        height: '48',
        'stroke-width': '2'
    }
};

// Debounce function to prevent excessive icon initialization
let iconInitTimeout = null;
function initIcons(delay = 0) {
    if (typeof lucide === 'undefined') return;
    
    // Clear any pending icon initialization
    if (iconInitTimeout) {
        clearTimeout(iconInitTimeout);
    }
    
    if (delay === 0) {
        // Immediate initialization
        lucide.createIcons({
            attrs: ICON_CONFIG.default,
            nameAttr: 'data-lucide'
        });
    } else {
        // Debounced initialization
        iconInitTimeout = setTimeout(() => {
            lucide.createIcons({
                attrs: ICON_CONFIG.default,
                nameAttr: 'data-lucide'
            });
        }, delay);
    }
}

// Batch icon initialization for multiple DOM updates
let iconBatchTimeout = null;
const iconBatchQueue = new Set();

function scheduleIconInit(context = 'default') {
    iconBatchQueue.add(context);
    
    if (iconBatchTimeout) {
        clearTimeout(iconBatchTimeout);
    }
    
    iconBatchTimeout = setTimeout(() => {
        if (typeof lucide !== 'undefined') {
            lucide.createIcons({
                attrs: ICON_CONFIG.default,
                nameAttr: 'data-lucide'
            });
        }
        iconBatchQueue.clear();
    }, 0); // Immediate initialization to prevent flash
}

// Default services (used for initial setup)
const DEFAULT_SERVICES = [
    { id: 1, name: 'Haircut', price: 30 },
    { id: 2, name: 'Massage', price: 60 },
    { id: 3, name: 'Facial', price: 45 },
    { id: 4, name: 'Manicure', price: 25 },
    { id: 5, name: 'Pedicure', price: 30 },
    { id: 6, name: 'Hair Coloring', price: 80 },
    { id: 7, name: 'Spa Treatment', price: 100 }
];

// Get services from localStorage
function getServices() {
    const services = JSON.parse(localStorage.getItem(STORAGE_KEYS.services) || '[]');
    return services.length > 0 ? services : DEFAULT_SERVICES;
}

// Get service price by name
function getServicePrice(serviceName) {
    const services = getServices();
    const service = services.find(s => s.name === serviceName);
    return service ? service.price : 0;
}

// Get services as price object (for backward compatibility)
function getServicePrices() {
    const services = getServices();
    const prices = {};
    services.forEach(service => {
        prices[service.name] = service.price;
    });
    return prices;
}

// ===================================
// INITIALIZATION
// ===================================

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    // Initialize icons once after DOM is ready
    initIcons();
});

function initializeApp() {
    // Initialize localStorage if empty
    if (!localStorage.getItem(STORAGE_KEYS.customers)) {
        localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.appointments)) {
        localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.transactions)) {
        localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.archive)) {
        localStorage.setItem(STORAGE_KEYS.archive, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.services)) {
        localStorage.setItem(STORAGE_KEYS.services, JSON.stringify(DEFAULT_SERVICES));
    }

    // Setup event listeners
    setupEventListeners();

    // Load initial data
    loadCustomerGrid();
    loadAppointmentCards();
    loadServicesGrid();
    updateDashboard();
    updateReports();
    
    // Batch icon initialization after all initial loads
    scheduleIconInit('initial-load');
}

// ===================================
// EVENT LISTENERS
// ===================================

function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', handleNavigation);
    });

    // Customer management
    document.getElementById('addCustomerBtn').addEventListener('click', openAddCustomerModal);
    document.getElementById('customerForm').addEventListener('submit', handleCustomerSubmit);
    document.getElementById('customerSearch').addEventListener('input', handleCustomerSearch);
    
    // Phone number formatting
    document.getElementById('customerContact').addEventListener('input', formatPhoneNumber);

    // Appointment management
    document.getElementById('newAppointmentBtn').addEventListener('click', openNewAppointmentModal);
    document.getElementById('appointmentForm').addEventListener('submit', handleAppointmentSubmit);
    
    // Calendar and time picker event listeners
    const dateDisplay = document.getElementById('appointmentDateDisplay');
    const timeDisplay = document.getElementById('appointmentTimeDisplay');
    const prevBtn = document.getElementById('prevMonth');
    const nextBtn = document.getElementById('nextMonth');
    
    if (dateDisplay) {
        dateDisplay.addEventListener('click', function(e) {
            toggleCalendar();
        });
    }
    
    if (timeDisplay) {
        timeDisplay.addEventListener('click', function(e) {
            toggleTimePicker();
        });
    }
    

    
    if (prevBtn) {
        prevBtn.addEventListener('click', previousMonth);
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', nextMonth);
    }
    
    // Service checkboxes - update total price
    document.querySelectorAll('input[name="service"]').forEach(checkbox => {
        checkbox.addEventListener('change', updateTotalPrice);
    });
    
    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', handleFilterTab);
    });

    // Appointment search and filters
    const appointmentSearch = document.getElementById('appointmentSearch');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');
    const filterDateFromBtn = document.getElementById('filterDateFromBtn');
    const filterDateToBtn = document.getElementById('filterDateToBtn');
    
    if (appointmentSearch) {
        appointmentSearch.addEventListener('input', handleAppointmentSearch);
    }
    
    // Custom date filter buttons
    if (filterDateFromBtn) {
        filterDateFromBtn.addEventListener('click', toggleFilterFromCalendar);
    }
    
    if (filterDateToBtn) {
        filterDateToBtn.addEventListener('click', toggleFilterToCalendar);
    }
    
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearAppointmentFilters);
    }
    
    // Close filter calendars when clicking outside
    document.addEventListener('click', function(event) {
        const fromCalendar = document.getElementById('filterFromCalendar');
        const toCalendar = document.getElementById('filterToCalendar');
        const fromBtn = document.getElementById('filterDateFromBtn');
        const toBtn = document.getElementById('filterDateToBtn');
        
        if (fromCalendar && !fromCalendar.contains(event.target) && !fromBtn.contains(event.target)) {
            fromCalendar.classList.remove('show');
        }
        if (toCalendar && !toCalendar.contains(event.target) && !toBtn.contains(event.target)) {
            toCalendar.classList.remove('show');
        }
    });

    // Payment filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.addEventListener('click', handlePaymentFilter);
    });

    // Close day button
    document.getElementById('closeDayBtnTop').addEventListener('click', handleCloseDay);

    // Modal close buttons
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            this.closest('.modal').style.display = 'none';
        });
    });

    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
        
        // Close customer menus when clicking outside
        if (!event.target.closest('.customer-menu')) {
            closeAllCustomerMenus();
        }
        
        // Close service menus when clicking outside
        if (!event.target.closest('.service-menu')) {
            closeAllServiceMenus();
        }
        
        // Close custom dropdown when clicking outside
        if (!event.target.closest('.custom-dropdown')) {
            closeCustomerDropdown();
        }
        
        // Close calendar and time picker when clicking outside
        if (!event.target.closest('.custom-calendar-wrapper')) {
            closeCalendar();
        }
        if (!event.target.closest('.custom-time-wrapper')) {
            closeTimePicker();
        }
    });

    // Mobile menu toggle
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', toggleMobileSidebar);
    }
    
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', toggleMobileSidebar);
    }
    
    // Close mobile sidebar when clicking nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                closeMobileSidebar();
            }
        });
    });
    
    // Service management
    document.getElementById('addServiceBtn').addEventListener('click', openAddServiceModal);
    document.getElementById('serviceForm').addEventListener('submit', handleServiceSubmit);
    
    // Report date range filters
    document.querySelectorAll('.date-range-chip').forEach(chip => {
        chip.addEventListener('click', handleReportRangeChange);
    });
}

// ===================================
// NAVIGATION
// ===================================

function handleNavigation(event) {
    event.preventDefault();
    
    // Get the actual link element (in case user clicked on icon or span)
    const link = event.target.closest('.nav-link');
    if (!link) return;
    
    const sectionId = link.dataset.section;
    
    // Don't do anything if clicking the already active section
    if (link.classList.contains('active')) return;
    
    // Find currently active section
    const currentSection = document.querySelector('.content-section.active');
    
    // Remove active class from all links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Add active class to clicked link
    link.classList.add('active');
    
    // Animate out current section
    if (currentSection) {
        currentSection.classList.add('exiting');
        currentSection.classList.remove('active');
        
        // Wait for exit animation to complete before showing new section
        setTimeout(() => {
            currentSection.classList.remove('exiting');
            currentSection.style.display = 'none';
            
            // Show new section with animation
            const newSection = document.getElementById(sectionId);
            if (newSection) {
                newSection.style.display = 'block';
                // Force reflow to ensure animation plays
                void newSection.offsetWidth;
                newSection.classList.add('active');
            }
            
            // Refresh data when switching sections
            if (sectionId === 'customers') {
                loadCustomerGrid();
            } else if (sectionId === 'appointments') {
                loadAppointmentCards();
            } else if (sectionId === 'payment') {
                loadPaymentTable();
            } else if (sectionId === 'dashboard') {
                updateDashboard();
            } else if (sectionId === 'reports') {
                updateReports();
            }
            
            // Batch icon refresh after navigation
            scheduleIconInit('navigation');
        }, 300); // Match the slideOutFade animation duration
    } else {
        // No current section, just show the new one
        const newSection = document.getElementById(sectionId);
        if (newSection) {
            newSection.style.display = 'block';
            void newSection.offsetWidth;
            newSection.classList.add('active');
        }
        
        // Refresh data
        if (sectionId === 'customers') {
            loadCustomerGrid();
        } else if (sectionId === 'appointments') {
            loadAppointmentCards();
        } else if (sectionId === 'payment') {
            loadPaymentTable();
        } else if (sectionId === 'dashboard') {
            updateDashboard();
        } else if (sectionId === 'reports') {
            updateReports();
        }
        
        scheduleIconInit('navigation');
    }
}

// ===================================
// CUSTOMER MANAGEMENT
// ===================================

function openAddCustomerModal() {
    currentEditCustomerId = null;
    document.getElementById('addCustomerModal').style.display = 'block';
    document.getElementById('customerForm').reset();
    document.getElementById('customerModalTitle').textContent = 'New Customer';
    
    // Icons already initialized, no need to refresh for modal open
}

function openEditCustomerModal(customerId) {
    currentEditCustomerId = customerId;
    const customers = getCustomers();
    const customer = customers.find(c => c.id === customerId);
    
    if (!customer) return;
    
    document.getElementById('customerName').value = customer.name;
    document.getElementById('customerContact').value = customer.contact || '';
    document.getElementById('customerNotes').value = customer.notes || '';
    document.getElementById('customerModalTitle').textContent = 'Edit Customer';
    document.getElementById('addCustomerModal').style.display = 'block';
    
    // Close the dropdown menu
    closeAllCustomerMenus();
    
    // Icons already initialized, no need to refresh
}

function toggleCustomerMenu(customerId) {
    const menu = document.getElementById(`menu-${customerId}`);
    const isOpen = menu.classList.contains('show');
    
    // Close all menus first
    closeAllCustomerMenus();
    
    // Toggle current menu
    if (!isOpen) {
        menu.classList.add('show');
    }
}

function closeAllCustomerMenus() {
    document.querySelectorAll('.customer-menu-dropdown').forEach(menu => {
        menu.classList.remove('show');
    });
}

function viewCustomerHistory(customerId) {
    const customers = getCustomers();
    const customer = customers.find(c => c.id === customerId);
    
    if (!customer) return;
    
    // Close the dropdown menu
    closeAllCustomerMenus();
    
    // Get customer appointments
    const appointments = getAppointments().filter(apt => apt.customerId === customerId);
    const transactions = getTransactions().filter(txn => txn.customerId === customerId);
    
    // Calculate stats
    const totalAppointments = appointments.length;
    const totalSpent = transactions.reduce((sum, txn) => sum + txn.amount, 0);
    const customerSince = customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : 'N/A';
    
    // Update modal content
    document.getElementById('customerHistoryName').textContent = `${customer.name} - History`;
    document.getElementById('historyTotalAppointments').textContent = totalAppointments;
    document.getElementById('historyTotalSpent').textContent = `$${totalSpent.toFixed(2)}`;
    document.getElementById('historyCustomerSince').textContent = customerSince;
    
    // Show notes if available
    const notesSection = document.getElementById('historyNotesSection');
    if (customer.notes && customer.notes.trim()) {
        document.getElementById('historyCustomerNotes').textContent = customer.notes;
        notesSection.style.display = 'block';
    } else {
        notesSection.style.display = 'none';
    }
    
    // Render appointment history
    const historyList = document.getElementById('customerHistoryList');
    if (appointments.length === 0) {
        historyList.innerHTML = `
            <div class="history-empty">
                <i data-lucide="calendar-x"></i>
                <p>No appointments yet</p>
            </div>
        `;
    } else {
        // Sort appointments by date (newest first)
        const sortedAppointments = appointments.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        historyList.innerHTML = sortedAppointments.map(apt => {
            const services = Array.isArray(apt.services) ? apt.services : [apt.service];
            const servicesDisplay = services.join(', ');
            const date = new Date(apt.date).toLocaleDateString();
            const statusClass = apt.status.toLowerCase().replace(' ', '-');
            
            return `
                <div class="history-item">
                    <div class="history-item-header">
                        <div class="history-item-date">${date} at ${apt.time}</div>
                        <span class="history-item-status ${statusClass}">${apt.status}</span>
                    </div>
                    <div class="history-item-services">${servicesDisplay}</div>
                </div>
            `;
        }).join('');
    }
    
    // Show modal
    document.getElementById('customerHistoryModal').style.display = 'block';
    
    // Batch icon initialization for dynamically loaded history
    scheduleIconInit('customer-history');
}

function closeCustomerHistoryModal() {
    document.getElementById('customerHistoryModal').style.display = 'none';
}

function closeAddCustomerModal() {
    document.getElementById('addCustomerModal').style.display = 'none';
    document.getElementById('customerForm').reset();
    document.getElementById('customerModalTitle').textContent = 'New Customer';
    currentEditCustomerId = null;
}

function handleCustomerSubmit(event) {
    event.preventDefault();
    
    const name = document.getElementById('customerName').value.trim();
    const contact = document.getElementById('customerContact').value.trim();
    const notes = document.getElementById('customerNotes').value.trim();
    
    if (!name) {
        alert('Please enter customer name');
        return;
    }
    
    // Show loading state
    showLoading('Saving customer...');
    
    // Simulate async operation with setTimeout
    setTimeout(() => {
        if (currentEditCustomerId) {
            // Update existing customer
            updateCustomer(currentEditCustomerId, name, contact, notes);
        } else {
            // Add new customer
            addCustomer(name, contact, notes);
        }
        
        // Reset form and close modal
        document.getElementById('customerForm').reset();
        closeAddCustomerModal();
        currentEditCustomerId = null;
        
        loadCustomerGrid();
        updateDashboard();
        
        // Hide loading state
        hideLoading();
    }, 300);
}

function addCustomer(name, contact, notes = '') {
    const customers = getCustomers();
    const newCustomer = {
        id: Date.now(),
        name: name,
        contact: contact,
        notes: notes,
        createdAt: new Date().toISOString()
    };
    
    customers.push(newCustomer);
    localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
}

function updateCustomer(id, name, contact, notes) {
    const customers = getCustomers();
    const index = customers.findIndex(c => c.id === id);
    
    if (index !== -1) {
        customers[index].name = name;
        customers[index].contact = contact;
        customers[index].notes = notes;
        localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
    }
}

function deleteCustomer(id) {
    if (!confirm('Are you sure you want to delete this customer?')) {
        return;
    }
    
    // Check if customer has appointments
    const appointments = getAppointments();
    const hasAppointments = appointments.some(apt => apt.customerId === id);
    
    if (hasAppointments) {
        alert('Cannot delete customer with existing appointments');
        return;
    }
    
    const customers = getCustomers();
    const filtered = customers.filter(c => c.id !== id);
    localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(filtered));
    
    loadCustomerGrid();
    updateDashboard();
}

function handleCustomerSearch(event) {
    const searchTerm = event.target.value.toLowerCase();
    const customers = getCustomers();
    
    const filtered = customers.filter(customer => 
        customer.name.toLowerCase().includes(searchTerm) ||
        customer.contact.toLowerCase().includes(searchTerm)
    );
    
    displayCustomerGrid(filtered);
}

function loadCustomerGrid() {
    const customers = getCustomers();
    displayCustomerGrid(customers);
    updateCustomerCount(customers.length);
}

function updateCustomerCount(count) {
    const countText = count === 1 ? '1 registered customer' : `${count} registered customers`;
    document.getElementById('customersCount').textContent = countText;
}

function displayCustomerGrid(customers) {
    const grid = document.getElementById('customerGrid');
    
    if (customers.length === 0) {
        grid.innerHTML = `
            <div class="customer-grid-empty">
                <i data-lucide="users" style="width: 48px; height: 48px;"></i>
                <p>No customers found</p>
            </div>
        `;
        scheduleIconInit('customer-empty');
        return;
    }
    
    grid.innerHTML = customers.map(customer => {
        const initials = customer.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        const contactDisplay = customer.contact || 'No contact';
        return `
            <div class="customer-card">
                <div class="customer-avatar">${initials}</div>
                <div class="customer-info">
                    <div class="customer-name">${customer.name}</div>
                    <div class="customer-phone">
                        <i data-lucide="phone" style="width: 14px; height: 14px;"></i>
                        <span>${contactDisplay}</span>
                    </div>
                </div>
                <div class="customer-actions">
                    <div class="customer-menu">
                        <button class="customer-menu-btn" onclick="toggleCustomerMenu(${customer.id})">
                            <i data-lucide="more-vertical" style="width: 18px; height: 18px;"></i>
                        </button>
                        <div class="customer-menu-dropdown" id="menu-${customer.id}">
                            <button onclick="openEditCustomerModal(${customer.id})">
                                <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
                                <span>Edit</span>
                            </button>
                            <button onclick="viewCustomerHistory(${customer.id})">
                                <i data-lucide="history" style="width: 16px; height: 16px;"></i>
                                <span>View History</span>
                            </button>
                            <button onclick="deleteCustomer(${customer.id})" class="delete-option">
                                <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                                <span>Delete</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    // Batch icon initialization for customer grid
    scheduleIconInit('customer-grid');
}

function loadCustomerDropdown() {
    const customers = getCustomers();
    const menu = document.getElementById('customerDropdownMenu');
    
    if (customers.length === 0) {
        menu.innerHTML = '<div class="custom-dropdown-empty">No customers available</div>';
        return;
    }
    
    menu.innerHTML = customers.map(customer => `
        <button type="button" class="custom-dropdown-item" onclick="selectCustomer(${customer.id}, '${customer.name.replace(/'/g, "\\'")}')">
            <span>${customer.name}</span>
        </button>
    `).join('');
}

function selectCustomer(customerId, customerName) {
    document.getElementById('appointmentCustomer').value = customerId;
    document.getElementById('selectedCustomerText').textContent = customerName;
    closeCustomerDropdown();
    
    // Display customer notes if available
    const customers = getCustomers();
    const customer = customers.find(c => c.id === customerId);
    const notesDisplay = document.getElementById('customerNotesDisplay');
    const notesText = document.getElementById('customerNotesText');
    
    if (customer && customer.notes && customer.notes.trim()) {
        notesText.textContent = customer.notes;
        notesDisplay.style.display = 'flex';
    } else {
        notesDisplay.style.display = 'none';
    }
    
    // Batch icon initialization
    scheduleIconInit('customer-dropdown');
}

function toggleCustomerDropdown() {
    const menu = document.getElementById('customerDropdownMenu');
    const isOpen = menu.classList.contains('show');
    
    if (isOpen) {
        closeCustomerDropdown();
    } else {
        menu.classList.add('show');
    }
    
    // Icons already initialized, no need to refresh for dropdown toggle
}

function closeCustomerDropdown() {
    const menu = document.getElementById('customerDropdownMenu');
    menu.classList.remove('show');
}

// ===================================
// APPOINTMENT MANAGEMENT
// ===================================

let currentFilter = 'all';
let appointmentSearchTerm = '';
let filterDateFrom = '';
let filterDateTo = '';

function openNewAppointmentModal() {
    document.getElementById('newAppointmentModal').style.display = 'block';
    loadCustomerDropdown();
    renderServiceCheckboxes(); // Render dynamic service checkboxes
    document.getElementById('appointmentForm').reset();
    document.getElementById('selectedCustomerText').textContent = 'Select Customer';
    document.getElementById('customerNotesDisplay').style.display = 'none';
    updateTotalPrice();
    
    // Reset calendar and time picker
    currentCalendarDate = new Date();
    selectedDate = null;
    document.getElementById('selectedDateText').textContent = 'Select Date';
    document.getElementById('appointmentDate').value = '';
    document.getElementById('selectedTimeText').textContent = 'Select Time';
    document.getElementById('appointmentTime').value = '';
    
    // Initialize calendar
    renderCalendar();
    
    // Add event listener to dropdown button
    const dropdownBtn = document.getElementById('customerDropdownBtn');
    if (dropdownBtn) {
        dropdownBtn.onclick = toggleCustomerDropdown;
    }
    
    // Batch icon initialization for dropdown
    scheduleIconInit('appointment-modal');
}

function closeNewAppointmentModal() {
    document.getElementById('newAppointmentModal').style.display = 'none';
    document.getElementById('appointmentForm').reset();
}

function updateTotalPrice() {
    const checkboxes = document.querySelectorAll('input[name="service"]:checked');
    let total = 0;
    
    checkboxes.forEach(checkbox => {
        total += parseInt(checkbox.dataset.price);
    });
    
    document.getElementById('totalAmount').textContent = `$${total}`;
}

function handleFilterTab(event) {
    // Remove active class from all tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Add active class to clicked tab
    event.currentTarget.classList.add('active');
    
    // Get filter value
    currentFilter = event.currentTarget.dataset.filter;
    
    // Load appointments immediately without animation
    loadAppointmentCards();
}

function handleAppointmentSearch(event) {
    appointmentSearchTerm = event.target.value;
    loadAppointmentCards();
}

function formatDateDisplay(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function clearAppointmentFilters() {
    appointmentSearchTerm = '';
    filterDateFrom = '';
    filterDateTo = '';
    
    document.getElementById('appointmentSearch').value = '';
    document.getElementById('filterDateFromText').textContent = 'From Date';
    document.getElementById('filterDateToText').textContent = 'To Date';
    
    loadAppointmentCards();
    
    // Icons will be initialized by loadAppointmentCards
}

function handleAppointmentSubmit(event) {
    event.preventDefault();
    
    const customerId = parseInt(document.getElementById('appointmentCustomer').value);
    const checkboxes = document.querySelectorAll('input[name="service"]:checked');
    const date = document.getElementById('appointmentDate').value;
    const time = document.getElementById('appointmentTime').value;
    
    if (!customerId) {
        alert('Please select a customer');
        return;
    }
    
    if (checkboxes.length === 0) {
        alert('Please select at least one service');
        return;
    }
    
    if (!date || !time) {
        alert('Please select date and time');
        return;
    }
    
    // Get selected services as array
    const services = Array.from(checkboxes).map(cb => cb.value);
    
    // Check for double booking
    if (checkDoubleBooking(customerId, date, time)) {
        const customers = getCustomers();
        const customer = customers.find(c => c.id === customerId);
        const customerName = customer ? customer.name : 'This customer';
        alert(`${customerName} already has an appointment on ${date} at ${time}. Please choose a different time slot.`);
        return;
    }
    
    // Show loading state
    showLoading('Booking appointment...');
    
    // Simulate async operation with setTimeout
    setTimeout(() => {
        // Book appointment with multiple services
        bookAppointment(customerId, services, date, time);
        
        // Reset form and close modal
        document.getElementById('appointmentForm').reset();
        closeNewAppointmentModal();
        
        loadAppointmentCards();
        updateDashboard();
        
        // Hide loading state
        hideLoading();
    }, 400);
}

function convertTo12Hour(time24) {
    // Convert 24-hour time (HH:MM) to 12-hour format (HH:MM AM/PM)
    if (!time24) return '';
    
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    
    return `${hour12}:${minutes} ${ampm}`;
}

function checkDoubleBooking(customerId, date, time) {
    const appointments = getAppointments();
    
    // Ensure customerId is a number for comparison
    const customerIdNum = parseInt(customerId);
    
    // Check if customer already has an appointment at this date and time
    // Exclude appointments that are already Paid (completed and archived soon)
    const hasConflict = appointments.some(apt => {
        const customerMatch = apt.customerId === customerIdNum;
        const dateMatch = apt.date === date;
        const timeMatch = apt.time === time;
        const notPaid = apt.status !== 'Paid';
        
        return customerMatch && dateMatch && timeMatch && notPaid;
    });
    
    return hasConflict;
}

function bookAppointment(customerId, services, date, time) {
    const appointments = getAppointments();
    const newAppointment = {
        id: Date.now(),
        customerId: customerId,
        services: services, // Now an array
        date: date,
        time: time,
        status: 'Booked',
        createdAt: new Date().toISOString()
    };
    
    appointments.push(newAppointment);
    localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(appointments));
}

function updateStatus(appointmentId, newStatus) {
    const appointments = getAppointments();
    const index = appointments.findIndex(apt => apt.id === appointmentId);
    
    if (index !== -1) {
        appointments[index].status = newStatus;
        localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(appointments));
        
        loadAppointmentCards();
        updateDashboard();
        updateReports();
    }
}

function deleteAppointment(id) {
    if (!confirm('Are you sure you want to delete this appointment?')) {
        return;
    }
    
    const appointments = getAppointments();
    const filtered = appointments.filter(apt => apt.id !== id);
    localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(filtered));
    
    loadAppointmentCards();
    updateDashboard();
}

function loadAppointmentCards() {
    const appointments = getAppointments();
    const customers = getCustomers();
    const container = document.getElementById('appointmentCards');
    
    // Filter appointments based on current filter
    let filtered = appointments;
    if (currentFilter !== 'all') {
        filtered = appointments.filter(apt => apt.status === currentFilter);
    }
    
    // Apply search filter
    if (appointmentSearchTerm) {
        const searchLower = appointmentSearchTerm.toLowerCase();
        filtered = filtered.filter(apt => {
            const customer = customers.find(c => c.id === apt.customerId);
            const customerName = customer ? customer.name.toLowerCase() : '';
            return customerName.includes(searchLower);
        });
    }
    
    // Apply date range filter
    if (filterDateFrom) {
        filtered = filtered.filter(apt => apt.date >= filterDateFrom);
    }
    if (filterDateTo) {
        filtered = filtered.filter(apt => apt.date <= filterDateTo);
    }
    
    // Update counts in badges
    updateAppointmentCounts(appointments);
    
    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="appointment-cards-empty">
                <i data-lucide="calendar-x" style="width: 48px; height: 48px;"></i>
                <p>No ${currentFilter === 'all' ? '' : currentFilter.toLowerCase()} appointments found</p>
            </div>
        `;
        scheduleIconInit('appointment-empty');
        return;
    }
    
    container.innerHTML = filtered.map(apt => {
        const customer = customers.find(c => c.id === apt.customerId);
        const customerName = customer ? customer.name : 'Unknown';
        
        // Handle both old (single service) and new (multiple services) format
        const services = Array.isArray(apt.services) ? apt.services : [apt.service];
        const serviceBadges = services.map(s => `<span class="service-badge">${s}</span>`).join('');
        
        let actionButtons = '';
        
        if (apt.status === 'Booked') {
            actionButtons = `
                <button class="btn btn-sm btn-info" onclick="updateStatus(${apt.id}, 'Ongoing')">
                    Start Service
                </button>
            `;
        } else if (apt.status === 'Ongoing') {
            actionButtons = `
                <button class="btn btn-sm btn-success" onclick="updateStatus(${apt.id}, 'Done')">
                    Mark Done
                </button>
            `;
        } else if (apt.status === 'Paid') {
            actionButtons = `<span style="color: #10b981; font-weight: 600;">✓ Completed</span>`;
        } else if (apt.status === 'Done') {
            actionButtons = `<span style="color: #9ca3af; font-style: italic;">Pending Payment</span>`;
        }
        
        return `
            <div class="appointment-card">
                <div class="appointment-card-header">
                    <div>
                        <div class="appointment-customer">${customerName}</div>
                        <div class="appointment-datetime">
                            <i data-lucide="calendar"></i>
                            <span>${apt.date} at ${convertTo12Hour(apt.time)}</span>
                        </div>
                    </div>
                    <span class="status-badge status-${apt.status.toLowerCase()}">${apt.status}</span>
                </div>
                <div class="appointment-services">
                    ${serviceBadges}
                </div>
                <div class="appointment-footer">
                    <div class="appointment-card-actions">
                        ${actionButtons}
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    // Batch icon initialization for appointment cards
    scheduleIconInit('appointment-cards');
}

function updateAppointmentCounts(appointments) {
    const total = appointments.length;
    const booked = appointments.filter(apt => apt.status === 'Booked').length;
    const ongoing = appointments.filter(apt => apt.status === 'Ongoing').length;
    const done = appointments.filter(apt => apt.status === 'Done').length;
    
    document.getElementById('badgeAll').textContent = total;
    document.getElementById('badgeBooked').textContent = booked;
    document.getElementById('badgeOngoing').textContent = ongoing;
    document.getElementById('badgeDone').textContent = done;
    
    const countText = total === 1 ? '1 appointment' : `${total} appointments`;
    document.getElementById('appointmentsCount').textContent = countText;
}

// ===================================
// PAYMENT PROCESSING
// ===================================

let currentPaymentFilter = 'pending';

function handlePaymentFilter(event) {
    // Remove active class from all filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.remove('active');
    });
    
    // Add active class to clicked chip
    event.currentTarget.classList.add('active');
    
    // Get filter value
    currentPaymentFilter = event.currentTarget.dataset.paymentFilter;
    
    // Load payments immediately without animation
    loadPaymentTable();
}

function loadPaymentTable() {
    // Update payment statistics
    updatePaymentStats();
    
    // Load payments based on current filter
    if (currentPaymentFilter === 'pending') {
        loadPendingPayments();
        document.getElementById('pendingPaymentsSection').style.display = 'block';
        document.getElementById('completedPaymentsSection').style.display = 'none';
    } else {
        loadCompletedPayments();
        document.getElementById('pendingPaymentsSection').style.display = 'none';
        document.getElementById('completedPaymentsSection').style.display = 'block';
    }
    
    // Batch icon initialization for payment section
    scheduleIconInit('payment-section');
}

function updatePaymentStats() {
    const today = getLocalDateString();
    const appointments = getAppointments();
    const transactions = getTransactions();
    const customers = getCustomers();
    
    // Pending payments (status = "Done")
    const pendingPayments = appointments.filter(apt => apt.status === 'Done');
    const pendingAmount = pendingPayments.reduce((total, apt) => {
        const services = Array.isArray(apt.services) ? apt.services : [apt.service];
        return total + services.reduce((sum, service) => sum + getServicePrice(service), 0);
    }, 0);
    
    // Completed payments today
    const todayTransactions = transactions.filter(txn => txn.date === today);
    const completedAmount = todayTransactions.reduce((sum, txn) => sum + txn.amount, 0);
    
    // Average transaction
    const avgTransaction = todayTransactions.length > 0 ? Math.round(completedAmount / todayTransactions.length) : 0;
    
    // Update stats
    document.getElementById('pendingPaymentsCount').textContent = pendingPayments.length;
    document.getElementById('pendingPaymentsAmount').textContent = `$${pendingAmount}`;
    
    document.getElementById('completedPaymentsCount').textContent = todayTransactions.length;
    document.getElementById('completedPaymentsAmount').textContent = `$${completedAmount}`;
    
    document.getElementById('totalRevenueToday').textContent = `$${completedAmount}`;
    document.getElementById('averageTransaction').textContent = `$${avgTransaction}`;
    document.getElementById('transactionCount').textContent = `${todayTransactions.length} transaction${todayTransactions.length !== 1 ? 's' : ''}`;
    
    // Update badges
    document.getElementById('pendingBadge').textContent = pendingPayments.length;
    document.getElementById('completedBadge').textContent = todayTransactions.length;
}

function loadPendingPayments() {
    const appointments = getAppointments();
    const customers = getCustomers();
    const grid = document.getElementById('pendingPaymentsGrid');
    
    const pendingPayments = appointments.filter(apt => apt.status === 'Done');
    
    if (pendingPayments.length === 0) {
        grid.innerHTML = `
            <div class="payment-empty">
                <i data-lucide="check-circle"></i>
                <p>No pending payments</p>
                <small>All payments have been processed!</small>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = pendingPayments.map(apt => {
        const customer = customers.find(c => c.id === apt.customerId);
        const customerName = customer ? customer.name : 'Unknown';
        
        const services = Array.isArray(apt.services) ? apt.services : [apt.service];
        const amount = services.reduce((total, service) => total + getServicePrice(service), 0);
        
        const serviceTags = services.map(s => `<span class="payment-service-tag">${s}</span>`).join('');
        
        return `
            <div class="payment-card">
                <div class="payment-card-row">
                    <div class="payment-left">
                        <div class="payment-customer-name">
                            ${customerName}
                        </div>
                        <div class="payment-datetime">
                            <i data-lucide="calendar"></i>
                            ${apt.date} at ${convertTo12Hour(apt.time)}
                        </div>
                        <div class="payment-services">
                            ${serviceTags}
                        </div>
                    </div>
                    <div class="payment-right">
                        <div class="payment-amount-badge">$${amount}</div>
                        <button class="btn btn-success" onclick="processPayment(${apt.id})">
                            Mark as Paid
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function loadCompletedPayments() {
    const today = getLocalDateString();
    const transactions = getTransactions();
    const grid = document.getElementById('completedPaymentsGrid');
    
    const todayTransactions = transactions.filter(txn => txn.date === today);
    
    if (todayTransactions.length === 0) {
        grid.innerHTML = `
            <div class="payment-empty">
                <i data-lucide="inbox"></i>
                <p>No completed payments today</p>
                <small>Processed payments will appear here</small>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = todayTransactions.map(txn => {
        const services = txn.services || [txn.service];
        const serviceTags = services.map(s => `<span class="payment-service-tag">${s}</span>`).join('');
        
        return `
            <div class="payment-card completed-payment-card">
                <div class="payment-card-row">
                    <div class="payment-left">
                        <div class="payment-customer-name">
                            ${txn.customerName}
                        </div>
                        <div class="payment-datetime">
                            <i data-lucide="calendar"></i>
                            ${txn.date} at ${convertTo12Hour(txn.time)}
                        </div>
                        <div class="payment-services">
                            ${serviceTags}
                        </div>
                    </div>
                    <div class="payment-right">
                        <div class="payment-amount-badge">$${txn.amount}</div>
                        <span class="completed-badge">
                            <i data-lucide="check-circle"></i>
                            Paid
                        </span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function processPayment(appointmentId) {
    const appointments = getAppointments();
    const appointment = appointments.find(apt => apt.id === appointmentId);
    
    if (!appointment || appointment.status !== 'Done') {
        alert('Invalid appointment for payment');
        return;
    }
    
    const customers = getCustomers();
    const customer = customers.find(c => c.id === appointment.customerId);
    
    // Handle both old (single service) and new (multiple services) format
    const services = Array.isArray(appointment.services) ? appointment.services : [appointment.service];
    const servicesDisplay = services.join(', ');
    
    // Calculate total for multiple services
    const totalPrice = services.reduce((total, service) => total + getServicePrice(service), 0);
    
    // Show loading state
    showLoading('Processing payment...');
    
    // Simulate async payment processing
    setTimeout(() => {
        // Create transaction
        const transaction = {
            id: Date.now(),
            appointmentId: appointmentId,
            customerId: appointment.customerId,
            customerName: customer ? customer.name : 'Unknown',
            service: servicesDisplay,
            services: services,
            amount: totalPrice,
            date: appointment.date,
            time: appointment.time,
            paymentDate: new Date().toISOString()
        };
        
        // Save transaction
        const transactions = getTransactions();
        transactions.push(transaction);
        localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
        
        // Update appointment status to Paid
        updateStatus(appointmentId, 'Paid');
        
        // Refresh payment table if on payment section
        loadPaymentTable();
        
        // Hide loading state
        hideLoading();
        
        // Show receipt
        showReceipt(transaction);
    }, 500);
}

function showReceipt(transaction) {
    document.getElementById('receiptTxnId').textContent = transaction.id;
    document.getElementById('receiptCustomer').textContent = transaction.customerName;
    document.getElementById('receiptService').textContent = transaction.service;
    document.getElementById('receiptDateTime').textContent = `${transaction.date} ${transaction.time}`;
    document.getElementById('receiptAmount').textContent = `$${transaction.amount}`;
    
    document.getElementById('receiptModal').style.display = 'block';
    
    // Icons already initialized, no need to refresh for receipt modal
}

function closeReceiptModal() {
    document.getElementById('receiptModal').style.display = 'none';
}

// ===================================
// DASHBOARD
// ===================================

function updateDashboard() {
    const today = getLocalDateString();
    const appointments = getAppointments();
    const transactions = getTransactions();
    
    // Update dashboard date
    updateDashboardDate();
    
    // Filter today's data
    const todayAppointments = appointments.filter(apt => apt.date === today);
    const completedToday = todayAppointments.filter(apt => apt.status === 'Done' || apt.status === 'Paid');
    const activeToday = todayAppointments.filter(apt => apt.status === 'Booked' || apt.status === 'Ongoing');
    const todayTransactions = transactions.filter(txn => txn.date === today);
    
    const totalSales = todayTransactions.reduce((sum, txn) => sum + txn.amount, 0);
    
    // Update stats
    document.getElementById('todayAppointments').textContent = todayAppointments.length;
    document.getElementById('completedServices').textContent = completedToday.length;
    document.getElementById('todaySales').textContent = `$${totalSales}`;
    document.getElementById('activeServices').textContent = activeToday.length;
    
    // Load service breakdown
    loadServiceBreakdown(todayAppointments);
}

function updateDashboardDate() {
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const formattedDate = today.toLocaleDateString('en-US', options);
    document.getElementById('dashboardDate').textContent = formattedDate;
}

function loadServiceBreakdown(todayAppointments) {
    const container = document.getElementById('serviceBreakdownToday');
    
    if (todayAppointments.length === 0) {
        container.innerHTML = `
            <div class="service-breakdown-empty">
                <i data-lucide="calendar-off" style="width: 40px; height: 40px;"></i>
                <p>No services booked today.</p>
            </div>
        `;
        scheduleIconInit('dashboard-empty');
        return;
    }
    
    // Count services and calculate total income per service
    const serviceData = {};
    todayAppointments.forEach(apt => {
        const services = Array.isArray(apt.services) ? apt.services : [apt.service];
        services.forEach(service => {
            if (!serviceData[service]) {
                serviceData[service] = {
                    count: 0,
                    totalIncome: 0
                };
            }
            serviceData[service].count++;
            serviceData[service].totalIncome += getServicePrice(service);
        });
    });
    
    // Generate service items with count and total income
    const serviceItems = Object.keys(serviceData).map(service => `
        <div class="service-item">
            <div class="service-info">
                <span class="service-name">${service}</span>
                <span class="service-income">$${serviceData[service].totalIncome}</span>
            </div>
            <span class="service-count">${serviceData[service].count}</span>
        </div>
    `).join('');
    
    container.innerHTML = serviceItems;
}


// ===================================
// REPORTS
// ===================================

// ===================================
// REPORTS DATE RANGE HANDLING
// ===================================

function handleReportRangeChange(event) {
    // Remove active class from all chips
    document.querySelectorAll('.date-range-chip').forEach(chip => {
        chip.classList.remove('active');
    });
    
    // Add active class to clicked chip
    event.currentTarget.classList.add('active');
    
    // Get range value
    currentReportRange = event.currentTarget.dataset.range;
    
    // Show/hide custom date picker
    const customPanel = document.getElementById('customDateRangePanel');
    if (currentReportRange === 'custom') {
        customPanel.style.display = 'block';
        // Set default dates if not already set
        if (!reportStartDate || !reportEndDate) {
            const today = new Date();
            const weekAgo = new Date(today);
            weekAgo.setDate(today.getDate() - 7);
            
            reportStartDate = getLocalDateString(weekAgo);
            reportEndDate = getLocalDateString(today);
        }
        // Initialize the calendars
        initializeReportCalendars();
    } else {
        customPanel.style.display = 'none';
        // Update reports immediately for preset ranges
        updateReports();
    }
}

// Report calendar state
let reportFromCalendarDate = new Date();
let reportToCalendarDate = new Date();

function initializeReportCalendars() {
    reportFromCalendarDate = reportStartDate ? new Date(reportStartDate) : new Date();
    reportToCalendarDate = reportEndDate ? new Date(reportEndDate) : new Date();
    
    renderReportFromCalendar();
    renderReportToCalendar();
    
    // Update button text if dates are set
    if (reportStartDate) {
        document.getElementById('reportFromDateText').textContent = formatDateDisplay(reportStartDate);
    }
    if (reportEndDate) {
        document.getElementById('reportToDateText').textContent = formatDateDisplay(reportEndDate);
    }
    
    // Add event listeners
    document.getElementById('reportFromDateBtn').addEventListener('click', toggleReportFromCalendar);
    document.getElementById('reportToDateBtn').addEventListener('click', toggleReportToCalendar);
    
    // Close calendars when clicking outside
    document.addEventListener('click', function(event) {
        const fromCalendar = document.getElementById('reportFromCalendar');
        const toCalendar = document.getElementById('reportToCalendar');
        const fromBtn = document.getElementById('reportFromDateBtn');
        const toBtn = document.getElementById('reportToDateBtn');
        
        if (fromCalendar && !fromCalendar.contains(event.target) && !fromBtn.contains(event.target)) {
            fromCalendar.classList.remove('show');
        }
        if (toCalendar && !toCalendar.contains(event.target) && !toBtn.contains(event.target)) {
            toCalendar.classList.remove('show');
        }
    });
    
    scheduleIconInit('report-calendars');
}

function toggleReportFromCalendar() {
    const calendar = document.getElementById('reportFromCalendar');
    calendar.classList.toggle('show');
    document.getElementById('reportToCalendar').classList.remove('show');
}

function toggleReportToCalendar() {
    const calendar = document.getElementById('reportToCalendar');
    calendar.classList.toggle('show');
    document.getElementById('reportFromCalendar').classList.remove('show');
}

function prevReportFromMonth() {
    reportFromCalendarDate.setMonth(reportFromCalendarDate.getMonth() - 1);
    renderReportFromCalendar();
}

function nextReportFromMonth() {
    reportFromCalendarDate.setMonth(reportFromCalendarDate.getMonth() + 1);
    renderReportFromCalendar();
}

function prevReportToMonth() {
    reportToCalendarDate.setMonth(reportToCalendarDate.getMonth() - 1);
    renderReportToCalendar();
}

function nextReportToMonth() {
    reportToCalendarDate.setMonth(reportToCalendarDate.getMonth() + 1);
    renderReportToCalendar();
}

function renderReportFromCalendar() {
    const year = reportFromCalendarDate.getFullYear();
    const month = reportFromCalendarDate.getMonth();
    
    document.getElementById('reportFromMonthYear').textContent = 
        reportFromCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    let html = '';
    
    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        html += `<div class="calendar-day other-month">${day}</div>`;
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isSelected = reportStartDate === dateStr;
        const isToday = dateStr === getLocalDateString();
        
        let classes = 'calendar-day';
        if (isSelected) classes += ' selected';
        if (isToday) classes += ' today';
        
        html += `<div class="${classes}" onclick="selectReportFromDate('${dateStr}')">${day}</div>`;
    }
    
    document.getElementById('reportFromDays').innerHTML = html;
    scheduleIconInit('report-from-calendar');
}

function renderReportToCalendar() {
    const year = reportToCalendarDate.getFullYear();
    const month = reportToCalendarDate.getMonth();
    
    document.getElementById('reportToMonthYear').textContent = 
        reportToCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    let html = '';
    
    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        html += `<div class="calendar-day other-month">${day}</div>`;
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isSelected = reportEndDate === dateStr;
        const isToday = dateStr === getLocalDateString();
        
        let classes = 'calendar-day';
        if (isSelected) classes += ' selected';
        if (isToday) classes += ' today';
        
        html += `<div class="${classes}" onclick="selectReportToDate('${dateStr}')">${day}</div>`;
    }
    
    document.getElementById('reportToDays').innerHTML = html;
    scheduleIconInit('report-to-calendar');
}

function selectReportFromDate(dateStr) {
    reportStartDate = dateStr;
    document.getElementById('reportFromDateText').textContent = formatDateDisplay(dateStr);
    document.getElementById('reportFromCalendar').classList.remove('show');
    renderReportFromCalendar();
}

function selectReportToDate(dateStr) {
    reportEndDate = dateStr;
    document.getElementById('reportToDateText').textContent = formatDateDisplay(dateStr);
    document.getElementById('reportToCalendar').classList.remove('show');
    renderReportToCalendar();
}

function applyCustomReportRange() {
    if (!reportStartDate || !reportEndDate) {
        alert('Please select both start and end dates');
        return;
    }
    
    if (reportStartDate > reportEndDate) {
        alert('Start date must be before end date');
        return;
    }
    
    updateReports();
}

function getReportDateRange() {
    const today = new Date();
    let startDate, endDate;
    
    switch (currentReportRange) {
        case 'today':
            startDate = endDate = getLocalDateString(today);
            break;
            
        case 'week':
            // Get start of week (Sunday)
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            startDate = getLocalDateString(startOfWeek);
            endDate = getLocalDateString(today);
            break;
            
        case 'month':
            // Get start of month
            const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            startDate = getLocalDateString(startOfMonth);
            endDate = getLocalDateString(today);
            break;
            
        case 'custom':
            startDate = reportStartDate;
            endDate = reportEndDate;
            break;
            
        default:
            startDate = endDate = getLocalDateString(today);
    }
    
    return { startDate, endDate };
}

function formatDateRangeDisplay(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    
    if (startDate === endDate) {
        return start.toLocaleDateString('en-US', options);
    } else {
        return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}`;
    }
}

function updateReports() {
    const { startDate, endDate } = getReportDateRange();
    const appointments = getAppointments();
    const transactions = getTransactions();
    
    // Filter data by date range
    const rangeAppointments = appointments.filter(apt => 
        apt.date >= startDate && apt.date <= endDate
    );
    const completedInRange = rangeAppointments.filter(apt => 
        apt.status === 'Done' || apt.status === 'Paid'
    );
    const rangeTransactions = transactions.filter(txn => 
        txn.date >= startDate && txn.date <= endDate
    );
    
    const totalSales = rangeTransactions.reduce((sum, txn) => sum + txn.amount, 0);
    
    // Update subtitle with date range
    const dateRangeText = formatDateRangeDisplay(startDate, endDate);
    document.getElementById('reportsSubtitle').textContent = `Performance from ${dateRangeText}`;
    
    // Update chart subtitle with date range
    const chartSubtitle = document.getElementById('chartDateRange');
    if (chartSubtitle) {
        chartSubtitle.textContent = dateRangeText;
    }
    
    // Update report stats
    document.getElementById('reportTodayAppointments').textContent = rangeAppointments.length;
    document.getElementById('reportCompletedServices').textContent = completedInRange.length;
    document.getElementById('reportTodaySales').textContent = `$${totalSales}`;
    document.getElementById('reportTotalTransactions').textContent = rangeTransactions.length;
    
    // Generate service popularity chart with filtered data
    generateServicePopularityChart(rangeAppointments);
    
    // Batch icon initialization for reports
    scheduleIconInit('reports');
}

function generateServicePopularityChart(appointments) {
    const chartContainer = document.getElementById('servicePopularityChart');
    
    if (appointments.length === 0) {
        chartContainer.innerHTML = `
            <div class="chart-empty">
                <i data-lucide="inbox"></i>
                <p>No data yet</p>
                <small>Book some appointments to see reports!</small>
            </div>
        `;
        return;
    }
    
    // Count all services across all appointments
    const serviceCount = {};
    
    appointments.forEach(apt => {
        const services = Array.isArray(apt.services) ? apt.services : [apt.service];
        services.forEach(service => {
            if (!serviceCount[service]) {
                serviceCount[service] = 0;
            }
            serviceCount[service]++;
        });
    });
    
    // Convert to array and sort by count
    const sortedServices = Object.keys(serviceCount)
        .map(service => ({
            name: service,
            count: serviceCount[service]
        }))
        .sort((a, b) => b.count - a.count);
    
    if (sortedServices.length === 0) {
        chartContainer.innerHTML = `
            <div class="chart-empty">
                <i data-lucide="inbox"></i>
                <p>No data yet</p>
                <small>Book some appointments to see reports!</small>
            </div>
        `;
        return;
    }
    
    // Find max count for scaling
    const maxCount = Math.max(...sortedServices.map(s => s.count));
    
    // Generate vertical bar chart
    const chartHTML = sortedServices.map((service, index) => {
        const percentage = (service.count / maxCount) * 100;
        const colorClass = `color-${(index % 7) + 1}`;
        
        return `
            <div class="chart-bar-container" style="animation-delay: ${index * 0.1}s">
                <div class="chart-bar-track">
                    <div class="chart-bar-fill ${colorClass}" data-height="${percentage}">
                        ${service.count}
                    </div>
                </div>
                <div class="chart-bar-label">
                    <span class="chart-bar-service">${service.name}</span>
                    <span class="chart-bar-count">${service.count} booking${service.count !== 1 ? 's' : ''}</span>
                </div>
            </div>
        `;
    }).join('');
    
    chartContainer.innerHTML = chartHTML;
    
    // Trigger bar animations with staggered delays
    setTimeout(() => {
        const bars = chartContainer.querySelectorAll('.chart-bar-fill');
        bars.forEach((bar, index) => {
            const targetHeight = bar.getAttribute('data-height');
            setTimeout(() => {
                bar.classList.add('animate');
                bar.style.height = targetHeight + '%';
            }, index * 100);
        });
    }, 100);
}

// ===================================
// CUSTOM CALENDAR FUNCTIONS
// ===================================

function toggleCalendar() {
    const calendar = document.getElementById('customCalendar');
    const dateInput = document.getElementById('appointmentDateDisplay');
    
    if (!calendar || !dateInput) {
        return;
    }
    
    const isOpen = calendar.classList.contains('show');
    
    // Close time picker if open
    closeTimePicker();
    
    if (isOpen) {
        calendar.classList.remove('show');
        calendar.style.display = 'none';
        hidePickerBackdrop();
    } else {
        // Smart positioning with boundary detection
        calendar.style.display = 'block'; // Show temporarily to get dimensions
        calendar.classList.add('show');
        
        const isMobile = window.innerWidth <= 768;
        
        if (isMobile) {
            // Mobile: centered with backdrop
            showPickerBackdrop();
            // Position will be handled by CSS
        } else {
            // Desktop: smart positioning
            const rect = dateInput.getBoundingClientRect();
            const calendarRect = calendar.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const scrollY = window.scrollY || window.pageYOffset;
            const scrollX = window.scrollX || window.pageXOffset;
            
            let top = rect.bottom + 8;
            let left = rect.left;
            
            // Check if calendar overflows bottom of viewport
            if (top + calendarRect.height > viewportHeight + scrollY) {
                // Position above the input instead
                top = rect.top - calendarRect.height - 8;
                
                // If still overflows top, position at top of viewport with margin
                if (top < scrollY) {
                    top = scrollY + 10;
                }
            }
            
            // Check if calendar overflows right edge
            if (left + calendarRect.width > viewportWidth + scrollX) {
                // Align to right edge of input
                left = rect.right - calendarRect.width;
                
                // If still overflows, align to viewport edge
                if (left < scrollX) {
                    left = scrollX + 10;
                }
            }
            
            // Check if calendar overflows left edge
            if (left < scrollX) {
                left = scrollX + 10;
            }
            
            calendar.style.top = top + 'px';
            calendar.style.left = left + 'px';
        }
        
        renderCalendar();
    }
}

function closeCalendar() {
    const calendar = document.getElementById('customCalendar');
    if (calendar) {
        calendar.classList.remove('show');
        calendar.style.display = 'none';
        hidePickerBackdrop();
    }
}

function previousMonth() {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
    renderCalendar();
}

function nextMonth() {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
    renderCalendar();
}

function renderCalendar() {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    // Update month/year display
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('calendarMonthYear').textContent = `${monthNames[month]} ${year}`;
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    const calendarDays = document.getElementById('calendarDays');
    calendarDays.innerHTML = '';
    
    // Get all appointments to mark dates
    const appointments = getAppointments();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Add previous month's days
    for (let i = firstDay - 1; i >= 0; i--) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day other-month disabled';
        dayEl.textContent = daysInPrevMonth - i;
        calendarDays.appendChild(dayEl);
    }
    
    // Add current month's days
    for (let day = 1; day <= daysInMonth; day++) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        dayEl.textContent = day;
        
        const currentDate = new Date(year, month, day);
        currentDate.setHours(0, 0, 0, 0);
        // Fixed: Use local date string instead of UTC to avoid timezone shifts
        const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        
        // Check if this date is today
        const todayStr = getLocalDateString();
        if (dateString === todayStr) {
            dayEl.classList.add('today');
        }
        
        // Disable past dates
        if (currentDate < today) {
            dayEl.classList.add('disabled');
        } else {
            // Check if this date has appointments
            const hasAppointments = appointments.some(apt => apt.date === dateString);
            if (hasAppointments) {
                dayEl.classList.add('has-appointments');
            }
            
            // Check if this date is selected
            if (selectedDate === dateString) {
                dayEl.classList.add('selected');
            }
            
            // Add click handler
            dayEl.addEventListener('click', () => selectDate(dateString, day, month, year));
        }
        
        calendarDays.appendChild(dayEl);
    }
    
    // Add next month's days to fill the grid
    const totalCells = calendarDays.children.length;
    const remainingCells = 42 - totalCells; // 6 rows * 7 days
    for (let day = 1; day <= remainingCells; day++) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day other-month disabled';
        dayEl.textContent = day;
        calendarDays.appendChild(dayEl);
    }
    
    // Batch icon initialization for calendar
    scheduleIconInit('calendar');
}

function selectDate(dateString, day, month, year) {
    selectedDate = dateString;
    
    // Update hidden input and display
    document.getElementById('appointmentDate').value = dateString;
    
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const displayDate = `${monthNames[month]} ${day}, ${year}`;
    document.getElementById('selectedDateText').textContent = displayDate;
    
    // Clear time selection when date changes
    document.getElementById('appointmentTime').value = '';
    document.getElementById('selectedTimeText').textContent = 'Select Time';
    
    // Close calendar
    closeCalendar();
    
    // Re-render calendar to show selection
    renderCalendar();
    
    // Generate time slots for selected date
    generateTimeSlots(dateString);
}

// ===================================
// CUSTOM TIME PICKER FUNCTIONS
// ===================================

function toggleTimePicker() {
    const timePicker = document.getElementById('customTimePicker');
    const timeInput = document.getElementById('appointmentTimeDisplay');
    const selectedDateValue = document.getElementById('appointmentDate').value;
    
    if (!selectedDateValue) {
        alert('Please select a date first');
        return;
    }
    
    if (!timePicker || !timeInput) {
        return;
    }
    
    const isOpen = timePicker.classList.contains('show');
    
    // Close calendar if open
    closeCalendar();
    
    if (isOpen) {
        timePicker.classList.remove('show');
        timePicker.style.display = 'none';
        hidePickerBackdrop();
    } else {
        // Smart positioning with boundary detection
        timePicker.style.display = 'block'; // Show temporarily to get dimensions
        timePicker.classList.add('show');
        generateTimeSlots(selectedDateValue);
        
        const isMobile = window.innerWidth <= 768;
        
        if (isMobile) {
            // Mobile: centered with backdrop
            showPickerBackdrop();
            // Position will be handled by CSS
        } else {
            // Desktop: smart positioning
            const rect = timeInput.getBoundingClientRect();
            const pickerRect = timePicker.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const scrollY = window.scrollY || window.pageYOffset;
            const scrollX = window.scrollX || window.pageXOffset;
            
            let top = rect.bottom + 8;
            let left = rect.left;
            
            // Check if time picker overflows bottom of viewport
            if (top + pickerRect.height > viewportHeight + scrollY) {
                // Position above the input instead
                top = rect.top - pickerRect.height - 8;
                
                // If still overflows top, position at top of viewport with margin
                if (top < scrollY) {
                    top = scrollY + 10;
                }
            }
            
            // Check if time picker overflows right edge
            if (left + pickerRect.width > viewportWidth + scrollX) {
                // Align to right edge of input
                left = rect.right - pickerRect.width;
                
                // If still overflows, align to viewport edge
                if (left < scrollX) {
                    left = scrollX + 10;
                }
            }
            
            // Check if time picker overflows left edge
            if (left < scrollX) {
                left = scrollX + 10;
            }
            
            timePicker.style.top = top + 'px';
            timePicker.style.left = left + 'px';
        }
    }
}

function closeTimePicker() {
    const timePicker = document.getElementById('customTimePicker');
    hidePickerBackdrop();
    if (timePicker) {
        timePicker.classList.remove('show');
        timePicker.style.display = 'none';
    }
}

// ===================================
// PICKER BACKDROP HELPERS (Mobile)
// ===================================

function showPickerBackdrop() {
    let backdrop = document.getElementById('pickerBackdrop');
    if (backdrop) {
        backdrop.classList.add('show');
        // Close picker when clicking backdrop
        backdrop.onclick = function() {
            closeCalendar();
            closeTimePicker();
        };
    }
}

function hidePickerBackdrop() {
    let backdrop = document.getElementById('pickerBackdrop');
    if (backdrop) {
        backdrop.classList.remove('show');
        backdrop.onclick = null;
    }
}

function generateTimeSlots(selectedDate) {
    const timeSlotsContainer = document.getElementById('timeSlots');
    timeSlotsContainer.innerHTML = '';
    
    // Get all appointments for the selected date
    const appointments = getAppointments();
    const bookedTimes = appointments
        .filter(apt => apt.date === selectedDate && apt.status !== 'Paid')
        .map(apt => apt.time);
    
    // Generate time slots from 9 AM to 8 PM (30-minute intervals)
    const startHour = 9;
    const endHour = 20;
    const currentTime = document.getElementById('appointmentTime').value;
    
    for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
            const hourStr = hour.toString().padStart(2, '0');
            const minuteStr = minute.toString().padStart(2, '0');
            const timeValue = `${hourStr}:${minuteStr}`;
            const displayTime = convertTo12Hour(timeValue);
            
            const slotEl = document.createElement('div');
            slotEl.className = 'time-slot';
            slotEl.textContent = displayTime;
            
            // Check if this time is booked
            if (bookedTimes.includes(timeValue)) {
                slotEl.classList.add('booked');
            } else {
                // Check if selected
                if (currentTime === timeValue) {
                    slotEl.classList.add('selected');
                }
                
                // Add click handler for available slots
                slotEl.addEventListener('click', () => selectTime(timeValue, displayTime));
            }
            
            timeSlotsContainer.appendChild(slotEl);
        }
    }
}

function selectTime(timeValue, displayTime) {
    // Update hidden input and display
    document.getElementById('appointmentTime').value = timeValue;
    document.getElementById('selectedTimeText').textContent = displayTime;
    
    // Close time picker
    closeTimePicker();
}

// ===================================
// END OF DAY
// ===================================

function handleCloseDay() {
    if (!confirm('Are you sure you want to close the day? This will archive all completed appointments.')) {
        return;
    }
    
    const today = getLocalDateString();
    const appointments = getAppointments();
    const transactions = getTransactions();
    
    // Filter today's data
    const todayAppointments = appointments.filter(apt => apt.date === today);
    const completedToday = todayAppointments.filter(apt => apt.status === 'Paid');
    const todayTransactions = transactions.filter(txn => txn.date === today);
    
    const totalRevenue = todayTransactions.reduce((sum, txn) => sum + txn.amount, 0);
    
    // Archive completed appointments
    const archive = getArchive();
    const dayArchive = {
        date: today,
        appointments: completedToday,
        transactions: todayTransactions,
        totalRevenue: totalRevenue,
        archivedAt: new Date().toISOString()
    };
    
    archive.push(dayArchive);
    localStorage.setItem(STORAGE_KEYS.archive, JSON.stringify(archive));
    
    // Remove completed appointments from active list
    const remainingAppointments = appointments.filter(apt => {
        return !(apt.date === today && apt.status === 'Paid');
    });
    localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(remainingAppointments));
    
    // Clear today's transactions (they're archived)
    const remainingTransactions = transactions.filter(txn => txn.date !== today);
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(remainingTransactions));
    
    // Show summary
    showEODSummary(todayAppointments.length, completedToday.length, totalRevenue);
    
    // Refresh all views
    loadAppointmentCards();
    updateDashboard();
    updateReports();
}

function showEODSummary(totalAppointments, completedServices, totalRevenue) {
    document.getElementById('eodTotalAppointments').textContent = totalAppointments;
    document.getElementById('eodCompletedServices').textContent = completedServices;
    document.getElementById('eodTotalRevenue').textContent = `$${totalRevenue}`;
    
    document.getElementById('eodModal').style.display = 'block';
    
    // Batch icon initialization for service checkboxes
    setTimeout(() => {
        scheduleIconInit('service-checkboxes');
    }, 50);
}

function closeEODModal() {
    document.getElementById('eodModal').style.display = 'none';
}

// ===================================
// DATA RETRIEVAL HELPERS
// ===================================

function getCustomers() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.customers) || '[]');
}

function getAppointments() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.appointments) || '[]');
}

function getTransactions() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.transactions) || '[]');
}

function getArchive() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.archive) || '[]');
}

// ===================================
// PHONE NUMBER FORMATTING
// ===================================

function formatPhoneNumber(event) {
    const input = event.target;
    let value = input.value.replace(/\D/g, ''); // Remove all non-digits
    
    // Limit to 11 digits (Philippine format: 09xx-xxx-xxxx)
    if (value.length > 11) {
        value = value.slice(0, 11);
    }
    
    // Format as 0xxx-xxx-xxxx
    let formatted = '';
    if (value.length > 0) {
        formatted = value.substring(0, 4);
        if (value.length > 4) {
            formatted += '-' + value.substring(4, 7);
        }
        if (value.length > 7) {
            formatted += '-' + value.substring(7, 11);
        }
    }
    
    input.value = formatted;
}

// ===================================
// MOBILE SIDEBAR TOGGLE
// ===================================

function toggleMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    
    sidebar.classList.toggle('active');
    overlay.classList.toggle('active');
    
    // Prevent body scroll when sidebar is open
    if (sidebar.classList.contains('active')) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}

function closeMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    
    sidebar.classList.remove('active');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
}

// Initialize mobile menu toggle after DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const navLinks = document.querySelectorAll('.nav-link');
    
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', toggleMobileSidebar);
    }
    
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', closeMobileSidebar);
    }
    
    // Close sidebar when clicking a nav link on mobile
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                closeMobileSidebar();
            }
        });
    });
});

// ===================================
// CUSTOM CALENDAR & TIME PICKER
// ===================================

function initializeCalendarAndTimePicker() {
    // Add event listeners to calendar navigation buttons
    const prevMonthBtn = document.getElementById('prevMonthBtn');
    const nextMonthBtn = document.getElementById('nextMonthBtn');
    
    if (prevMonthBtn) {
        prevMonthBtn.onclick = function(e) {
            e.stopPropagation();
            previousMonth();
        };
    }
    
    if (nextMonthBtn) {
        nextMonthBtn.onclick = function(e) {
            e.stopPropagation();
            nextMonth();
        };
    }
    
    // Add event listeners to input wrappers - NO stopPropagation here!
    const dateInputWrapper = document.getElementById('dateInputWrapper');
    const timeInputWrapper = document.getElementById('timeInputWrapper');
    
    if (dateInputWrapper) {
        dateInputWrapper.onclick = function(e) {
            toggleCalendar(e);
        };
    }
    
    if (timeInputWrapper) {
        timeInputWrapper.onclick = function(e) {
            toggleTimePicker(e);
        };
    }
}

// ===================================
// SERVICE MANAGEMENT
// ===================================

function loadServicesGrid() {
    const services = getServices();
    const grid = document.getElementById('servicesGrid');
    const countElement = document.getElementById('servicesCount');
    
    if (!grid) return;
    
    // Update count
    if (countElement) {
        countElement.textContent = `${services.length} service${services.length !== 1 ? 's' : ''}`;
    }
    
    if (services.length === 0) {
        grid.innerHTML = `
            <div class="services-grid-empty">
                <i data-lucide="scissors"></i>
                <p>No services yet. Add your first service!</p>
            </div>
        `;
    } else {
        grid.innerHTML = services.map(service => `
            <div class="service-card" data-service-id="${service.id}">
                <div class="service-icon">
                    <i data-lucide="sparkles"></i>
                </div>
                <div class="service-info">
                    <div class="service-name">${service.name}</div>
                    <div class="service-price">$${service.price.toFixed(2)}</div>
                </div>
                <div class="service-actions">
                    <div class="service-menu">
                        <button class="service-menu-btn" onclick="toggleServiceMenu(${service.id})">
                            <i data-lucide="more-vertical" style="width: 18px; height: 18px;"></i>
                        </button>
                        <div class="service-menu-dropdown" id="service-menu-${service.id}">
                            <button onclick="editService(${service.id})">
                                <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
                                <span>Edit</span>
                            </button>
                            <button onclick="deleteService(${service.id})" class="delete-option">
                                <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                                <span>Delete</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    // Batch icon initialization for services grid
    scheduleIconInit('services-grid');
}

function toggleServiceMenu(serviceId) {
    const menu = document.getElementById(`service-menu-${serviceId}`);
    const isOpen = menu.classList.contains('show');
    
    // Close all menus first
    closeAllServiceMenus();
    
    // Toggle current menu
    if (!isOpen) {
        menu.classList.add('show');
    }
}

function closeAllServiceMenus() {
    document.querySelectorAll('.service-menu-dropdown').forEach(menu => {
        menu.classList.remove('show');
    });
}

function openAddServiceModal() {
    currentEditServiceId = null;
    document.getElementById('serviceModalTitle').textContent = 'Add Service';
    document.getElementById('serviceSubmitBtn').textContent = 'Add Service';
    document.getElementById('serviceForm').reset();
    document.getElementById('serviceId').value = '';
    document.getElementById('serviceModal').style.display = 'block';
}

function openEditServiceModal(service) {
    currentEditServiceId = service.id;
    document.getElementById('serviceModalTitle').textContent = 'Edit Service';
    document.getElementById('serviceSubmitBtn').textContent = 'Save Changes';
    document.getElementById('serviceId').value = service.id;
    document.getElementById('serviceName').value = service.name;
    document.getElementById('servicePrice').value = service.price;
    document.getElementById('serviceModal').style.display = 'block';
}

function closeServiceModal() {
    document.getElementById('serviceModal').style.display = 'none';
    currentEditServiceId = null;
}

function handleServiceSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('serviceName').value.trim();
    const price = parseFloat(document.getElementById('servicePrice').value);
    
    if (!name || isNaN(price) || price < 0) {
        alert('Please enter a valid service name and price');
        return;
    }
    
    const services = getServices();
    
    if (currentEditServiceId) {
        // Update existing service
        const index = services.findIndex(s => s.id === currentEditServiceId);
        if (index !== -1) {
            services[index] = { ...services[index], name, price };
        }
    } else {
        // Add new service
        const newId = services.length > 0 ? Math.max(...services.map(s => s.id)) + 1 : 1;
        services.push({ id: newId, name, price });
    }
    
    localStorage.setItem(STORAGE_KEYS.services, JSON.stringify(services));
    
    closeServiceModal();
    loadServicesGrid();
    renderServiceCheckboxes(); // Update appointment form
    updateDashboard(); // Update any displayed prices
    updateReports(); // Update charts
    
    // Batch icon initialization after service save
    scheduleIconInit('service-save');
}

function editService(serviceId) {
    const services = getServices();
    const service = services.find(s => s.id === serviceId);
    if (service) {
        openEditServiceModal(service);
    }
}

function deleteService(serviceId) {
    const services = getServices();
    const service = services.find(s => s.id === serviceId);
    
    if (!service) return;
    
    // Check if service is used in any appointments
    const appointments = getAppointments();
    const isInUse = appointments.some(apt => {
        const aptServices = Array.isArray(apt.services) ? apt.services : [apt.service];
        return aptServices.includes(service.name);
    });
    
    if (isInUse) {
        alert('Cannot delete this service because it is used in existing appointments. Please delete those appointments first.');
        return;
    }
    
    if (confirm(`Are you sure you want to delete "${service.name}"?`)) {
        const updatedServices = services.filter(s => s.id !== serviceId);
        localStorage.setItem(STORAGE_KEYS.services, JSON.stringify(updatedServices));
        loadServicesGrid();
        renderServiceCheckboxes();
        updateDashboard();
        updateReports();
    }
}

// ===================================
// DYNAMIC SERVICE CHECKBOXES
// ===================================

function renderServiceCheckboxes() {
    const container = document.getElementById('serviceCheckboxes');
    if (!container) return;
    
    const services = getServices();
    
    container.innerHTML = services.map(service => `
        <label class="service-checkbox">
            <input type="checkbox" name="service" value="${service.name}" data-price="${service.price}">
            <span class="service-label">
                <span class="service-name">${service.name}</span>
                <span class="service-price">$${service.price}</span>
            </span>
        </label>
    `).join('');
    
    // Re-attach event listeners
    container.querySelectorAll('input[name="service"]').forEach(checkbox => {
        checkbox.addEventListener('change', updateTotalPrice);
    });
}

// ===================================
// DATA EXPORT FUNCTIONS
// ===================================

function exportCustomers() {
    const customers = getCustomers();
    
    if (customers.length === 0) {
        alert('No customers to export');
        return;
    }
    
    showLoading('Exporting customers...');
    
    setTimeout(() => {
        // CSV Header
        let csv = 'ID,Name,Contact,Notes,Registered Date\n';
    
    // CSV Data
    customers.forEach(customer => {
        const notes = customer.notes ? customer.notes.replace(/"/g, '""') : '';
        const createdAt = customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : '';
        csv += `${customer.id},"${customer.name}","${customer.contact || ''}","${notes}","${createdAt}"\n`;
    });
    
        downloadCSV(csv, 'customers_export.csv');
        hideLoading();
    }, 300);
}

function exportAppointments() {
    const appointments = getAppointments();
    
    if (appointments.length === 0) {
        alert('No appointments to export');
        return;
    }
    
    showLoading('Exporting appointments...');
    
    setTimeout(() => {
        // CSV Header
        let csv = 'ID,Customer Name,Services,Date,Time,Status,Total Amount\n';
    
    // CSV Data
    appointments.forEach(apt => {
        const customers = getCustomers();
        const customer = customers.find(c => c.id === apt.customerId);
        const customerName = customer ? customer.name : 'Unknown';
        const services = Array.isArray(apt.services) ? apt.services.join('; ') : apt.service;
        const totalAmount = Array.isArray(apt.services) 
            ? apt.services.reduce((sum, s) => sum + getServicePrice(s), 0)
            : getServicePrice(apt.service);
        
        csv += `${apt.id},"${customerName}","${services}","${apt.date}","${apt.time}","${apt.status}",$${totalAmount.toFixed(2)}\n`;
    });
    
        downloadCSV(csv, 'appointments_export.csv');
        hideLoading();
    }, 300);
}

function exportTransactions() {
    const transactions = getTransactions();
    
    if (transactions.length === 0) {
        alert('No transactions to export');
        return;
    }
    
    showLoading('Exporting transactions...');
    
    setTimeout(() => {
        // CSV Header
        let csv = 'Transaction ID,Customer Name,Service,Date,Time,Amount\n';
    
    // CSV Data
    transactions.forEach(txn => {
        const services = txn.service || 'N/A';
        csv += `${txn.id},"${txn.customerName}","${services}","${txn.date}","${txn.time}",$${txn.amount.toFixed(2)}\n`;
    });
    
        downloadCSV(csv, 'transactions_export.csv');
        hideLoading();
    }, 300);
}

function exportAllData() {
    const customers = getCustomers();
    const appointments = getAppointments();
    const transactions = getTransactions();
    
    if (customers.length === 0 && appointments.length === 0 && transactions.length === 0) {
        alert('No data to export');
        return;
    }
    
    showLoading('Exporting all data...');
    
    setTimeout(() => {
        let csv = 'SALON DATA BACKUP\n\n';
    
    // Customers Section
    csv += 'CUSTOMERS\n';
    csv += 'ID,Name,Contact,Notes,Registered Date\n';
    customers.forEach(customer => {
        const notes = customer.notes ? customer.notes.replace(/"/g, '""') : '';
        const createdAt = customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : '';
        csv += `${customer.id},"${customer.name}","${customer.contact || ''}","${notes}","${createdAt}"\n`;
    });
    
    csv += '\nAPPOINTMENTS\n';
    csv += 'ID,Customer Name,Services,Date,Time,Status\n';
    appointments.forEach(apt => {
        const customers = getCustomers();
        const customer = customers.find(c => c.id === apt.customerId);
        const customerName = customer ? customer.name : 'Unknown';
        const services = Array.isArray(apt.services) ? apt.services.join('; ') : apt.service;
        csv += `${apt.id},"${customerName}","${services}","${apt.date}","${apt.time}","${apt.status}"\n`;
    });
    
    csv += '\nTRANSACTIONS\n';
    csv += 'Transaction ID,Customer Name,Service,Date,Time,Amount\n';
    transactions.forEach(txn => {
        const services = txn.service || 'N/A';
        csv += `${txn.id},"${txn.customerName}","${services}","${txn.date}","${txn.time}",$${txn.amount.toFixed(2)}\n`;
    });
    
    const date = getLocalDateString();
    downloadCSV(csv, `salon_backup_${date}.csv`);
    hideLoading();
    }, 500);
}

function downloadCSV(csvContent, filename) {
    // Add BOM for Excel compatibility
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (navigator.msSaveBlob) {
        // For IE
        navigator.msSaveBlob(blob, filename);
    } else {
        // For modern browsers
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.download = filename;
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
}

// ===================================
// FILTER CALENDAR FUNCTIONS
// ===================================

function toggleFilterFromCalendar() {
    const calendar = document.getElementById('filterFromCalendar');
    const toCalendar = document.getElementById('filterToCalendar');
    
    if (calendar.classList.contains('show')) {
        calendar.classList.remove('show');
    } else {
        toCalendar.classList.remove('show');
        renderFilterFromCalendar();
        calendar.classList.add('show');
    }
}

function toggleFilterToCalendar() {
    const calendar = document.getElementById('filterToCalendar');
    const fromCalendar = document.getElementById('filterFromCalendar');
    
    if (calendar.classList.contains('show')) {
        calendar.classList.remove('show');
    } else {
        fromCalendar.classList.remove('show');
        renderFilterToCalendar();
        calendar.classList.add('show');
    }
}

function renderFilterFromCalendar() {
    const year = filterFromDate.getFullYear();
    const month = filterFromDate.getMonth();
    
    document.getElementById('filterFromMonthYear').textContent = 
        new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    
    let html = '';
    
    // Previous month days
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
        html += `<div class="calendar-day other-month">${prevMonthDays - i}</div>`;
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
        const isSelected = filterDateFrom === dateStr;
        
        html += `<div class="calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" 
                     onclick="selectFilterFromDate('${dateStr}')">${day}</div>`;
    }
    
    // Next month days
    const remainingDays = 42 - (firstDay + daysInMonth);
    for (let day = 1; day <= remainingDays; day++) {
        html += `<div class="calendar-day other-month">${day}</div>`;
    }
    
    document.getElementById('filterFromDays').innerHTML = html;
    
    // Batch icon initialization for filter calendar
    scheduleIconInit('filter-from-calendar');
}

function renderFilterToCalendar() {
    const year = filterToDate.getFullYear();
    const month = filterToDate.getMonth();
    
    document.getElementById('filterToMonthYear').textContent = 
        new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    
    let html = '';
    
    // Previous month days
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
        html += `<div class="calendar-day other-month">${prevMonthDays - i}</div>`;
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
        const isSelected = filterDateTo === dateStr;
        
        html += `<div class="calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" 
                     onclick="selectFilterToDate('${dateStr}')">${day}</div>`;
    }
    
    // Next month days
    const remainingDays = 42 - (firstDay + daysInMonth);
    for (let day = 1; day <= remainingDays; day++) {
        html += `<div class="calendar-day other-month">${day}</div>`;
    }
    
    document.getElementById('filterToDays').innerHTML = html;
    
    // Batch icon initialization for filter calendar
    scheduleIconInit('filter-to-calendar');
}

function prevFilterFromMonth() {
    filterFromDate.setMonth(filterFromDate.getMonth() - 1);
    renderFilterFromCalendar();
}

function nextFilterFromMonth() {
    filterFromDate.setMonth(filterFromDate.getMonth() + 1);
    renderFilterFromCalendar();
}

function prevFilterToMonth() {
    filterToDate.setMonth(filterToDate.getMonth() - 1);
    renderFilterToCalendar();
}

function nextFilterToMonth() {
    filterToDate.setMonth(filterToDate.getMonth() + 1);
    renderFilterToCalendar();
}

function selectFilterFromDate(dateStr) {
    filterDateFrom = dateStr;
    document.getElementById('filterDateFromText').textContent = formatDateDisplay(dateStr);
    document.getElementById('filterFromCalendar').classList.remove('show');
    loadAppointmentCards();
}

function selectFilterToDate(dateStr) {
    filterDateTo = dateStr;
    document.getElementById('filterDateToText').textContent = formatDateDisplay(dateStr);
    document.getElementById('filterToCalendar').classList.remove('show');
    loadAppointmentCards();
}

