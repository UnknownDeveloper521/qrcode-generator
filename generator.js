/**
 * Product QR Code Generator - Main Logic
 * Handles QR code generation, image compression, and localStorage management
 */

// Configuration
const CONFIG = {
  PRODUCT_DISPLAY_URL: 'https://your-free-hosted-site.com/product.html', // Update after deployment
  COMPRESSION_QUALITY: 0.7,
  COMPRESSION_WIDTH: 600,
  STORAGE_KEY: 'qr_products',
  MAX_PRODUCTS: 50,
};

// State
let currentProductId = null;
let currentQRInstance = null;

/**
 * Initialize the application
 */
document.addEventListener('DOMContentLoaded', function() {
  initializeEventListeners();
  loadProductList();
  setupCharacterCounter();
  setupDragAndDrop();
});

/**
 * Setup all event listeners
 */
function initializeEventListeners() {
  const form = document.getElementById('generatorForm');
  form.addEventListener('submit', handleFormSubmit);
  form.addEventListener('reset', handleFormReset);

  // File input
  const fileInput = document.getElementById('productImage');
  fileInput.addEventListener('change', handleFileSelect);

  // Buttons
  document.getElementById('downloadQrBtn')?.addEventListener('click', downloadQRCode);
  document.getElementById('testLinkBtn')?.addEventListener('click', testLink);
  document.getElementById('newProductBtn')?.addEventListener('click', resetForm);
  document.getElementById('exportDataBtn')?.addEventListener('click', exportData);
  document.getElementById('clearDataBtn')?.addEventListener('click', clearAllData);
}

/**
 * Setup character counter for description
 */
function setupCharacterCounter() {
  const textarea = document.getElementById('productDetails');
  const counter = document.getElementById('charCount');
  
  textarea.addEventListener('input', function() {
    counter.textContent = this.value.length;
  });
}

/**
 * Setup drag and drop for file upload
 */
function setupDragAndDrop() {
  const label = document.getElementById('fileLabel');
  const input = document.getElementById('productImage');

  // Prevent default drag behaviors
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    label.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
  });

  // Highlight drop area when item is dragged over it
  ['dragenter', 'dragover'].forEach(eventName => {
    label.addEventListener(eventName, () => label.classList.add('drag-over'), false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    label.addEventListener(eventName, () => label.classList.remove('drag-over'), false);
  });

  // Handle dropped files
  label.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    input.files = files;
    handleFileSelect({ target: { files } });
  }, false);
}

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

/**
 * Handle file selection
 */
async function handleFileSelect(event) {
  const files = event.target.files;
  if (!files.length) return;

  const file = files[0];
  const errorElement = document.getElementById('productImageError');

  // Validation
  if (!file.type.startsWith('image/')) {
    showError('productImageError', 'Please select a valid image file');
    return;
  }

  if (file.size > 50 * 1024 * 1024) {
    showError('productImageError', 'Image size must be less than 50MB');
    return;
  }

  // Show file info
  document.getElementById('fileName').textContent = `📄 ${file.name}`;
  document.getElementById('fileSize').textContent = `Size: ${(file.size / 1024 / 1024).toFixed(2)} MB`;
  document.getElementById('fileInfo').classList.add('show');
  errorElement.classList.remove('show');

  // Show preview and compress
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      // Show preview
      document.getElementById('previewImg').src = img.src;
      document.getElementById('imagePreview').classList.add('show');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

/**
 * Compress image using Canvas API
 */
function compressImage(dataUrl, quality = CONFIG.COMPRESSION_QUALITY, maxWidth = CONFIG.COMPRESSION_WIDTH) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      // Calculate new dimensions
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      // Compress to JPEG
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed);
    };
    img.src = dataUrl;
  });
}

/**
 * Generate unique product ID
 */
function generateProductId() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 9);
  return `prod_${timestamp}_${random}`;
}

/**
 * Format date
 */
function formatDate(timestamp) {
  const date = new Date(timestamp);
  const options = { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  };
  return date.toLocaleDateString('en-US', options);
}

/**
 * Handle form submission
 */
async function handleFormSubmit(e) {
  e.preventDefault();

  // Clear previous errors
  clearErrors();

  // Get form values
  const productName = document.getElementById('productName').value.trim();
  const productDetails = document.getElementById('productDetails').value.trim();
  const fileInput = document.getElementById('productImage');

  // Validate
  let isValid = true;

  if (!productName) {
    showError('productNameError', 'Product name is required');
    isValid = false;
  }

  if (!productDetails) {
    showError('productDetailsError', 'Product details are required');
    isValid = false;
  }

  if (!fileInput.files.length) {
    showError('productImageError', 'Product image is required');
    isValid = false;
  }

  if (!isValid) return;

  // Show loading state
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = '⏳ Processing...';

  try {
    // Read and compress image
    const file = fileInput.files[0];
    const reader = new FileReader();

    reader.onload = async (event) => {
      const compressedImage = await compressImage(event.target.result);

      // Generate unique ID
      const productId = generateProductId();
      const currentDate = new Date().getTime();

      // Create product object
      const product = {
        id: productId,
        name: productName,
        details: productDetails,
        image: compressedImage,
        date: currentDate,
      };

      // Save to localStorage
      if (saveProduct(product)) {
        showAlert('success', 'Success!', `Product "${productName}" QR code generated successfully!`);

        // Generate QR code
        generateQRCode(product);

        // Reset form
        document.getElementById('generatorForm').reset();
        document.getElementById('charCount').textContent = '0';
        document.getElementById('imagePreview').classList.remove('show');
        document.getElementById('fileInfo').classList.remove('show');
        
        // Load updated product list
        loadProductList();
      } else {
        showAlert('error', 'Error', 'Failed to save product. Storage might be full.');
      }

      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    };

    reader.readAsDataURL(file);
  } catch (error) {
    console.error('Error:', error);
    showAlert('error', 'Error', 'An error occurred while processing the image.');
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}

/**
 * Save product to localStorage
 */
function saveProduct(product) {
  try {
    const products = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || {};

    // Check storage limit
    if (Object.keys(products).length >= CONFIG.MAX_PRODUCTS) {
      showAlert('warning', 'Storage Limit', `Maximum ${CONFIG.MAX_PRODUCTS} products allowed.`);
      return false;
    }

    products[product.id] = product;
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(products));
    return true;
  } catch (error) {
    console.error('Storage error:', error);
    return false;
  }
}

/**
 * Get product from localStorage
 */
function getProduct(productId) {
  try {
    const products = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || {};
    return products[productId] || null;
  } catch (error) {
    console.error('Error reading from storage:', error);
    return null;
  }
}

/**
 * Get all products
 */
function getAllProducts() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || {};
  } catch (error) {
    console.error('Error reading from storage:', error);
    return {};
  }
}

/**
 * Generate QR Code
 */
function generateQRCode(product) {
  // Clear previous QR code
  const qrContainer = document.getElementById('qrcode');
  qrContainer.innerHTML = '';
  if (currentQRInstance) {
    currentQRInstance = null;
  }

  currentProductId = product.id;

  // Generate URL with product ID
  const productUrl = `${CONFIG.PRODUCT_DISPLAY_URL}?id=${product.id}`;

  // Create QR Code
  const qrOptions = {
    text: productUrl,
    width: 256,
    height: 256,
    colorDark: '#000000',
    colorLight: '#ffffff',
    correctLevel: QRCode.CorrectLevel.H,
  };

  currentQRInstance = new QRCode(qrContainer, qrOptions);

  // Display product URL
  document.getElementById('qrUrl').textContent = productUrl;

  // Display product summary
  const summary = document.getElementById('productSummary');
  summary.innerHTML = `
    <p><strong>Name:</strong> ${product.name}</p>
    <p><strong>Generated:</strong> ${formatDate(product.date)}</p>
    <p><strong>ID:</strong> <code>${product.id}</code></p>
  `;

  // Show QR output
  document.getElementById('qrOutputContainer').style.display = 'block';
  document.getElementById('qrOutputContainer').scrollIntoView({ behavior: 'smooth' });
}

/**
 * Download QR Code as PNG
 */
function downloadQRCode() {
  if (!currentProductId) return;

  try {
    const canvas = document.querySelector('#qrcode canvas');
    if (!canvas) return;

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `qrcode_${currentProductId}.png`;
    link.click();

    showAlert('success', 'Success!', 'QR code downloaded successfully!');
  } catch (error) {
    console.error('Error:', error);
    showAlert('error', 'Error', 'Failed to download QR code.');
  }
}

/**
 * Test the QR link
 */
function testLink() {
  if (!currentProductId) return;

  const productUrl = `${CONFIG.PRODUCT_DISPLAY_URL}?id=${currentProductId}`;
  window.open(productUrl, '_blank');
}

/**
 * Reset form
 */
function resetForm() {
  document.getElementById('generatorForm').reset();
  document.getElementById('charCount').textContent = '0';
  document.getElementById('imagePreview').classList.remove('show');
  document.getElementById('fileInfo').classList.remove('show');
  document.getElementById('qrOutputContainer').style.display = 'none';
  clearErrors();
  currentProductId = null;
  
  // Scroll to form
  document.querySelector('.card').scrollIntoView({ behavior: 'smooth' });
}

/**
 * Handle form reset button
 */
function handleFormReset() {
  document.getElementById('charCount').textContent = '0';
  document.getElementById('imagePreview').classList.remove('show');
  document.getElementById('fileInfo').classList.remove('show');
  clearErrors();
}

/**
 * Load and display product list
 */
function loadProductList() {
  const products = getAllProducts();
  const productList = Object.values(products).sort((a, b) => b.date - a.date);
  const container = document.getElementById('productListContainer');
  const count = document.getElementById('productCount');

  count.textContent = `(${productList.length})`;

  if (productList.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <p>No products generated yet. Create your first QR code above!</p>
      </div>
    `;
    return;
  }

  // Show only last 10 products
  const recentProducts = productList.slice(0, 10);

  container.innerHTML = `
    <div class="product-list">
      ${recentProducts.map(product => `
        <div class="product-item">
          <div class="product-item-image">
            <img src="${product.image}" alt="${product.name}">
          </div>
          <div class="product-item-body">
            <div class="product-item-name">${product.name}</div>
            <div class="product-item-date">${formatDate(product.date)}</div>
            <div class="product-item-actions">
              <button class="btn btn-small btn-primary" onclick="viewProduct('${product.id}')">
                View
              </button>
              <button class="btn btn-small btn-danger" onclick="deleteProduct('${product.id}')">
                Delete
              </button>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

/**
 * View product details and generate QR code
 */
function viewProduct(productId) {
  const product = getProduct(productId);
  if (product) {
    generateQRCode(product);
  }
}

/**
 * Delete product
 */
function deleteProduct(productId) {
  if (confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
    try {
      const products = getAllProducts();
      delete products[productId];
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(products));
      loadProductList();
      showAlert('success', 'Deleted', 'Product deleted successfully!');
      
      if (currentProductId === productId) {
        document.getElementById('qrOutputContainer').style.display = 'none';
        currentProductId = null;
      }
    } catch (error) {
      console.error('Error:', error);
      showAlert('error', 'Error', 'Failed to delete product.');
    }
  }
}

/**
 * Export all products as JSON
 */
function exportData() {
  const products = getAllProducts();
  if (Object.keys(products).length === 0) {
    showAlert('warning', 'No Data', 'No products to export.');
    return;
  }

  const dataStr = JSON.stringify(products, null, 2);
  const link = document.createElement('a');
  link.href = `data:text/json;charset=utf-8,${encodeURIComponent(dataStr)}`;
  link.download = `qr_products_${new Date().toISOString().split('T')[0]}.json`;
  link.click();

  showAlert('success', 'Exported', 'Product data exported successfully!');
}

/**
 * Clear all data
 */
function clearAllData() {
  if (confirm('Are you sure? This will permanently delete ALL products. This action cannot be undone!')) {
    if (confirm('This is your last warning. All products will be lost. Continue?')) {
      try {
        localStorage.removeItem(CONFIG.STORAGE_KEY);
        loadProductList();
        document.getElementById('qrOutputContainer').style.display = 'none';
        currentProductId = null;
        showAlert('success', 'Cleared', 'All product data has been deleted.');
      } catch (error) {
        console.error('Error:', error);
        showAlert('error', 'Error', 'Failed to clear data.');
      }
    }
  }
}

/**
 * Show alert message
 */
function showAlert(type, title, message) {
  const container = document.getElementById('alertContainer');
  const alertId = `alert_${Date.now()}`;
  
  const alert = document.createElement('div');
  alert.id = alertId;
  alert.className = `alert alert-${type}`;
  alert.innerHTML = `
    <div class="alert-icon">${getAlertIcon(type)}</div>
    <div class="alert-content">
      <div class="alert-title">${title}</div>
      <p class="alert-message">${message}</p>
    </div>
    <button class="alert-close" onclick="document.getElementById('${alertId}').remove()">×</button>
  `;

  container.appendChild(alert);

  // Auto-remove after 5 seconds
  setTimeout(() => {
    const element = document.getElementById(alertId);
    if (element) element.remove();
  }, 5000);
}

/**
 * Get alert icon based on type
 */
function getAlertIcon(type) {
  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️',
  };
  return icons[type] || 'ℹ️';
}

/**
 * Show error message for form field
 */
function showError(fieldId, message) {
  const element = document.getElementById(fieldId);
  if (element) {
    element.textContent = message;
    element.classList.add('show');
  }
}

/**
 * Clear all error messages
 */
function clearErrors() {
  document.querySelectorAll('.form-error').forEach(element => {
    element.textContent = '';
    element.classList.remove('show');
  });
}

// Make functions global for inline onclick handlers
window.viewProduct = viewProduct;
window.deleteProduct = deleteProduct;