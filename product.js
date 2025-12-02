/**
 * Product Display Page - Main Logic
 * Handles product retrieval and display from localStorage
 */

const CONFIG = {
  STORAGE_KEY: 'qr_products',
};

/**
 * Initialize the page
 */
document.addEventListener('DOMContentLoaded', function() {
  loadProduct();
});

/**
 * Extract product ID from URL parameters
 */
function getProductIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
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
 * Load and display product
 */
function loadProduct() {
  const productId = getProductIdFromURL();

  if (!productId) {
    showNotFound();
    return;
  }

  // Try to get product from localStorage
  const product = getProduct(productId);

  // Simulate loading delay for better UX
  setTimeout(() => {
    if (product) {
      displayProduct(product);
    } else {
      showNotFound();
    }
  }, 500);
}

/**
 * Display product information
 */
function displayProduct(product) {
  // Hide loading state
  document.getElementById('loadingState').style.display = 'none';

  // Show product display
  document.getElementById('productDisplay').style.display = 'block';

  // Populate product information
  document.getElementById('productTitle').textContent = product.name;
  document.getElementById('productDetails').textContent = product.details;
  document.getElementById('productDate').textContent = formatDate(product.date);
  document.getElementById('productId').textContent = product.id;

  // Set product image
  const productImage = document.getElementById('productImage');
  productImage.src = product.image;
  productImage.alt = product.name;

  // Update document title
  document.title = `${product.name} - Product Details`;

  // Update Open Graph meta tags for social sharing
  updateOpenGraphMeta(product);

  // Store product data for sharing
  window.currentProduct = product;
}

/**
 * Update Open Graph meta tags for better link previews
 */
function updateOpenGraphMeta(product) {
  document.getElementById('ogTitle').setAttribute('content', product.name);
  document.getElementById('ogDescription').setAttribute('content', product.details.substring(0, 160) + '...');
  document.getElementById('ogImage').setAttribute('content', product.image);
}

/**
 * Show product not found message
 */
function showNotFound() {
  // Hide loading state
  document.getElementById('loadingState').style.display = 'none';

  // Show not found message
  document.getElementById('notFoundState').style.display = 'block';
}

/**
 * Print product details
 */
function printProduct() {
  if (!window.currentProduct) return;

  const product = window.currentProduct;

  // Create a new window for printing
  const printWindow = window.open('', '', 'width=800,height=600');
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Print - ${product.name}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
        .container { max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; margin-bottom: 40px; }
        .header h1 { font-size: 2em; margin-bottom: 10px; color: #2563eb; }
        .image { text-align: center; margin: 30px 0; }
        .image img { max-width: 100%; height: auto; max-height: 400px; }
        .details { margin: 30px 0; }
        .details h3 { font-size: 1.3em; margin: 20px 0 10px 0; color: #333; border-bottom: 2px solid #2563eb; padding-bottom: 5px; }
        .details p { white-space: pre-wrap; word-wrap: break-word; }
        .meta { background: #f0f0f0; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .meta p { margin: 5px 0; font-size: 0.9em; }
        .meta strong { color: #2563eb; }
        .footer { text-align: center; margin-top: 40px; font-size: 0.9em; color: #666; }
        @media print {
          body { background: white; }
          .footer { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${product.name}</h1>
          <p style="color: #666;">Product Details</p>
        </div>

        <div class="image">
          <img src="${product.image}" alt="${product.name}">
        </div>

        <div class="meta">
          <p><strong>Generated:</strong> ${formatDate(product.date)}</p>
          <p><strong>Product ID:</strong> ${product.id}</p>
        </div>

        <div class="details">
          <h3>Description</h3>
          <p>${product.details}</p>
        </div>

        <div class="footer">
          <p>This document was generated using the Product QR Code System.</p>
          <p>Printed on: ${new Date().toLocaleString()}</p>
        </div>
      </div>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
  
  // Print after content loads
  printWindow.onload = function() {
    printWindow.print();
  };
}

/**
 * Share product via Web Share API or copy link
 */
function shareProduct() {
  if (!window.currentProduct) return;

  const product = window.currentProduct;
  const url = window.location.href;
  const text = `Check out: ${product.name}`;

  // Try Web Share API first (mobile)
  if (navigator.share) {
    navigator.share({
      title: product.name,
      text: product.details.substring(0, 100),
      url: url,
    }).catch(err => {
      if (err.name !== 'AbortError') {
        console.error('Error sharing:', err);
      }
    });
  } else {
    // Fallback: copy to clipboard
    copyToClipboard(url);
  }
}

/**
 * Copy text to clipboard
 */
function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => {
      showAlert('success', 'Copied!', 'Product link copied to clipboard.');
    }).catch(() => {
      fallbackCopyToClipboard(text);
    });
  } else {
    fallbackCopyToClipboard(text);
  }
}

/**
 * Fallback copy to clipboard for older browsers
 */
function fallbackCopyToClipboard(text) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-999999px';
  document.body.appendChild(textArea);
  textArea.select();
  
  try {
    document.execCommand('copy');
    showAlert('success', 'Copied!', 'Product link copied to clipboard.');
  } catch (err) {
    showAlert('error', 'Error', 'Failed to copy to clipboard.');
  }
  
  document.body.removeChild(textArea);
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

// Make functions global for inline onclick handlers
window.printProduct = printProduct;
window.shareProduct = shareProduct;
window.formatDate = formatDate;