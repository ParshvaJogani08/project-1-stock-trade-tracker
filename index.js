// Get DOM elements
const stockInput = document.getElementById('stockInput');
const quantityInput = document.getElementById('quantityInput');
const priceInput = document.getElementById('priceInput');
const buyButton = document.getElementById('buyButton');
const sellButton = document.getElementById('sellButton');
const tradesTableBody = document.getElementById('tradesTableBody');
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const selectFileButton = document.getElementById('selectFileButton');

// Array to store trades
let trades = [];

// Stock symbol input - force uppercase and only allow alphanumeric characters
stockInput.addEventListener('input', (e) => {
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
});



// Function to validate inputs
function validateInputs() {
  const symbol = stockInput.value.trim();
  const quantity = quantityInput.value.trim();
  const price = priceInput.value.trim();
  
  if (!symbol || !/^[A-Z0-9]+$/.test(symbol)) {
    alert('Please enter a valid stock symbol');
    return false;
  }
  
  if (!quantity || quantity <= 0) {
    alert('Please enter a valid quantity');
    return false;
  }
  
  if (!price || price <= 0) {
    alert('Please enter a valid price');
    return false;
  }
  
  return true;
}

// Function to get available volume for a symbol
function getAvailableVolume(symbol) {
  let buyVolume = 0;
  let sellVolume = 0;
  
  trades.forEach(trade => {
    if (trade.symbol === symbol) {
      if (trade.orderType === 'Buy') {
        buyVolume += parseInt(trade.volume);
      } else {
        sellVolume += parseInt(trade.volume);
      }
    }
  });
  
  return buyVolume - sellVolume;
}

// Function to add trade to table
function addTradeToTable(symbol, volume, price, orderType) {
  const row = document.createElement('tr');
  
  const symbolCell = document.createElement('td');
  symbolCell.textContent = symbol.toUpperCase();
  
  const volumeCell = document.createElement('td');
  volumeCell.textContent = volume;
  
  const priceCell = document.createElement('td');
  priceCell.textContent = '$' + parseFloat(price).toFixed(2);
  
  const totalPrice = volume * parseFloat(price);
  const totalPriceCell = document.createElement('td');
  totalPriceCell.textContent = '$' + totalPrice.toFixed(2);
  
  const typeCell = document.createElement('td');
  typeCell.textContent = orderType;
  typeCell.className = orderType.toLowerCase();
  
  row.appendChild(symbolCell);
  row.appendChild(volumeCell);
  row.appendChild(priceCell);
  row.appendChild(totalPriceCell);
  row.appendChild(typeCell);
  
  tradesTableBody.appendChild(row);
}

// Function to handle trade submission
function submitTrade(orderType) {
  if (!validateInputs()) {
    return;
  }
  
  const symbol = stockInput.value.trim().toUpperCase();
  const volume = parseInt(quantityInput.value.trim());
  const price = priceInput.value.trim();
  
  // Check if sell order exceeds available volume
  if (orderType === 'Sell') {
    const availableVolume = getAvailableVolume(symbol);
    if (volume > availableVolume) {
      alert(`Cannot sell ${volume} shares of ${symbol}. Only ${availableVolume} shares available.`);
      return;
    }
  }
  
  // Add to trades array
  trades.push({
    symbol: symbol,
    volume: volume,
    price: price,
    totalPrice: volume * parseFloat(price),
    orderType: orderType
  });
  
  // Add to table
  addTradeToTable(symbol, volume, price, orderType);
  
  // Clear inputs
  stockInput.value = '';
  quantityInput.value = '';
  priceInput.value = '';
  stockInput.focus();
}

// Event listeners
buyButton.addEventListener('click', () => submitTrade('Buy'));
sellButton.addEventListener('click', () => submitTrade('Sell'));
exportButton.addEventListener('click', exportTradesToCSV);

// File upload event listeners
selectFileButton.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleFileSelect);

// Drag and drop event listeners
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    handleFile(files[0]);
  }
});

// Allow Enter key to submit
priceInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    submitTrade('Buy'); // Default to Buy on Enter
  }
});

// Function to export trades to CSV
function exportTradesToCSV() {
  if (trades.length === 0) {
    alert('No trades to export.');
    return;
  } 

  // Create CSV header
  let csvContent = 'Stock Symbol,Volume,Price,Total Price,Order Type\n';

  // Add each trade to CSV
  trades.forEach(trade => {
    csvContent += `${trade.symbol},${trade.volume},${trade.price},${trade.totalPrice.toFixed(2)},${trade.orderType}\n`;
  });

  // Create a blob with the CSV content
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  // Create a link to download the CSV
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url); 
  link.setAttribute('download', 'trades.csv');
  link.style.visibility = 'hidden';

  // Append the link to the document and trigger the download
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Function to handle file selection
function handleFileSelect(event) {
  const file = event.target.files[0];
  if (file) {
    handleFile(file);
  }
}

// Function to handle file processing
function handleFile(file) {
  if (!file.name.endsWith('.csv')) {
    alert('Please select a CSV file.');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const csvText = e.target.result;
    parseCSV(csvText, file.name);
  };
  reader.readAsText(file);
}

// Function to parse CSV and load trades
function parseCSV(csvText, fileName) {
  const lines = csvText.split('\n').filter(line => line.trim() !== '');
  
  if (lines.length < 2) {
    alert(`File "${fileName}": CSV file must have at least a header row and one data row.`);
    return;
  }

  // Clear existing trades
  trades = [];
  tradesTableBody.innerHTML = '';

  // Skip header row
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') continue;
    
    const columns = line.split(',');
    if (columns.length >= 5) {
      const symbol = columns[0].trim().toUpperCase();
      const volume = parseInt(columns[1].trim());
      const price = parseFloat(columns[2].trim());
      const orderType = columns[4].trim();

      // Validate data
      if (!symbol || !volume || !price || !orderType) {
        alert(`File "${fileName}": Invalid data in row ${i + 1}. Please check the CSV format.`);
        continue;
      }

      // Add to trades array
      trades.push({
        symbol: symbol,
        volume: volume,
        price: price,
        totalPrice: volume * price,
        orderType: orderType
      });

      // Add to table
      addTradeToTable(symbol, volume, price, orderType);
    } else {
      alert(`File "${fileName}": Row ${i + 1} does not have enough columns. Expected 5 columns.`);
    }
  }

  alert(`Successfully loaded ${trades.length} trades from "${fileName}".`);
}
