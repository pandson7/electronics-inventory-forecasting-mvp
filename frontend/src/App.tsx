import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import './App.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const API_BASE_URL = 'https://3tic3cj34d.execute-api.us-east-1.amazonaws.com/prod';

interface Product {
  product_id: string;
  name: string;
  category: string;
  price: number;
}

interface Forecast {
  date: string;
  predicted_demand: number;
  confidence_lower: number;
  confidence_upper: number;
}

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [loading, setLoading] = useState(false);
  const [newProduct, setNewProduct] = useState({
    product_id: '',
    name: '',
    category: '',
    price: 0
  });
  const [showAddProduct, setShowAddProduct] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/products`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const generateForecast = async () => {
    if (!selectedProduct) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/forecasts/generate`, {
        productId: selectedProduct
      });
      setForecasts(response.data.forecasts);
    } catch (error) {
      console.error('Error generating forecast:', error);
      alert('Error generating forecast. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const addProduct = async () => {
    try {
      await axios.post(`${API_BASE_URL}/products`, newProduct);
      setNewProduct({ product_id: '', name: '', category: '', price: 0 });
      setShowAddProduct(false);
      fetchProducts();
      alert('Product added successfully!');
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Error adding product. Please try again.');
    }
  };

  const uploadSampleData = () => {
    const sampleCsv = `product_id,sale_date,quantity_sold,revenue
PHONE001,2025-10-01,15,13499.85
PHONE001,2025-10-02,12,10799.88
LAPTOP001,2025-10-01,8,10399.92
LAPTOP001,2025-10-02,6,7799.94
TABLET001,2025-10-01,10,5999.90
TABLET001,2025-10-02,14,8399.86`;

    const fileContent = btoa(sampleCsv);
    
    axios.post(`${API_BASE_URL}/data/upload`, {
      fileName: 'sample-sales-data.csv',
      fileContent: fileContent
    }).then(() => {
      alert('Sample data uploaded successfully!');
    }).catch(error => {
      console.error('Error uploading data:', error);
      alert('Error uploading data. Please try again.');
    });
  };

  const chartData = {
    labels: forecasts.map(f => f.date),
    datasets: [
      {
        label: 'Predicted Demand',
        data: forecasts.map(f => f.predicted_demand),
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.1,
      },
      {
        label: 'Confidence Lower',
        data: forecasts.map(f => f.confidence_lower),
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.1)',
        borderDash: [5, 5],
        tension: 0.1,
      },
      {
        label: 'Confidence Upper',
        data: forecasts.map(f => f.confidence_upper),
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.1)',
        borderDash: [5, 5],
        tension: 0.1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Demand Forecast - Next 30 Days',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Electronics Inventory Demand Forecasting</h1>
      </header>

      <main className="main-content">
        <div className="controls-section">
          <div className="control-group">
            <h2>Products</h2>
            <select 
              value={selectedProduct} 
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="product-select"
            >
              <option value="">Select a product</option>
              {products.map(product => (
                <option key={product.product_id} value={product.product_id}>
                  {product.name} ({product.category})
                </option>
              ))}
            </select>
            
            <button 
              onClick={generateForecast} 
              disabled={!selectedProduct || loading}
              className="forecast-btn"
            >
              {loading ? 'Generating...' : 'Generate Forecast'}
            </button>
          </div>

          <div className="control-group">
            <h2>Data Management</h2>
            <button onClick={() => setShowAddProduct(!showAddProduct)} className="add-product-btn">
              {showAddProduct ? 'Cancel' : 'Add Product'}
            </button>
            <button onClick={uploadSampleData} className="upload-btn">
              Upload Sample Data
            </button>
          </div>
        </div>

        {showAddProduct && (
          <div className="add-product-form">
            <h3>Add New Product</h3>
            <div className="form-row">
              <input
                type="text"
                placeholder="Product ID"
                value={newProduct.product_id}
                onChange={(e) => setNewProduct({...newProduct, product_id: e.target.value})}
              />
              <input
                type="text"
                placeholder="Product Name"
                value={newProduct.name}
                onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
              />
              <input
                type="text"
                placeholder="Category"
                value={newProduct.category}
                onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
              />
              <input
                type="number"
                placeholder="Price"
                value={newProduct.price}
                onChange={(e) => setNewProduct({...newProduct, price: parseFloat(e.target.value)})}
              />
              <button onClick={addProduct} className="save-btn">Save Product</button>
            </div>
          </div>
        )}

        <div className="products-grid">
          <h2>Available Products</h2>
          <div className="products-list">
            {products.map(product => (
              <div key={product.product_id} className="product-card">
                <h3>{product.name}</h3>
                <p>Category: {product.category}</p>
                <p>Price: ${product.price}</p>
                <p>ID: {product.product_id}</p>
              </div>
            ))}
          </div>
        </div>

        {forecasts.length > 0 && (
          <div className="forecast-section">
            <h2>Demand Forecast</h2>
            <div className="chart-container">
              <Line data={chartData} options={chartOptions} />
            </div>
            
            <div className="forecast-summary">
              <h3>Forecast Summary</h3>
              <p>Average Predicted Demand: {Math.round(forecasts.reduce((sum, f) => sum + f.predicted_demand, 0) / forecasts.length)}</p>
              <p>Peak Demand: {Math.max(...forecasts.map(f => f.predicted_demand))}</p>
              <p>Minimum Demand: {Math.min(...forecasts.map(f => f.predicted_demand))}</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
