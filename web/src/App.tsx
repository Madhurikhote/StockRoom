
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import './App.css';

const API_URL = 'http://localhost:5000';

interface StockUpdate {
  itemId: string;
  siteId: string;
  stockOnHand: number;
}

function App() {
  const [itemId, setItemId] = useState('ITEM001');
  const [siteId, setSiteId] = useState('STORE001');
  const [stock, setStock] = useState(0);
  const [quantity, setQuantity] = useState('1');
  const [actor, setActor] = useState('Madhuri');
  const [connected, setConnected] = useState(false);
  const [message, setMessage] = useState('Connecting to server...');

  // Socket.io connection and initial stock loading
  useEffect(() => {
    const socket = io(API_URL);

    socket.on('connect', () => {
      setConnected(true);
      setMessage('Connected to StockRoom server');
    });

    socket.on('disconnect', () => {
      setConnected(false);
      setMessage('Disconnected from server');
    });

    socket.on('stock-update', (data: StockUpdate) => {
      if (data.itemId === itemId && data.siteId === siteId) {
        setStock(data.stockOnHand);
        setMessage('Stock updated in real time!');
      }
    });

    // Load current stock from API
    fetch(`${API_URL}/movements/stock/${itemId}/${siteId}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Unable to load stock');
        }
        return response.json();
      })
      .then((data) => {
        setStock(data.stockOnHand);
      })
      .catch((error) => {
        console.error('Stock loading error:', error);
        setMessage('Unable to load stock. Check backend server.');
      });

    return () => {
      socket.disconnect();
    };
  }, [itemId, siteId]);

  // Create stock movement
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsedQuantity = Number(quantity);

    if (!Number.isInteger(parsedQuantity) || parsedQuantity === 0) {
      setMessage('Enter a valid non-zero integer quantity.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/movements`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId,
          siteId,
          quantity: parsedQuantity,
          actor,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Movement creation failed');
      }

      setStock(data.stockOnHand);
      setQuantity('1');
      setMessage('Stock movement created successfully!');
    } catch (error) {
      console.error('Movement error:', error);
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong'
      );
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div className="logo">
          <span className="logo-icon">S</span>
          <h2>StockRoom</h2>
        </div>

        <div className="header-right">
          <span>Inventory Management System</span>
          <span className="user">Admin</span>
        </div>
      </header>

      <main className="main-content">
        <div className="welcome">
          <h1>Welcome to StockRoom</h1>
          <p>
            Manage your inventory, products, stores and stock
            movements in one place.
          </p>
        </div>

        <section className="stats">
          <div className="card">
            <h3>Total Products</h3>
            <h2>0</h2>
            <p>Products registered</p>
          </div>

          <div className="card">
            <h3>Total Stores</h3>
            <h2>0</h2>
            <p>Stores and godowns</p>
          </div>

          <div className="card">
            <h3>Stock Movements</h3>
            <h2>0</h2>
            <p>Total inventory movements</p>
          </div>

          <div className="card">
            <h3>Pending Transfers</h3>
            <h2>0</h2>
            <p>Transfers awaiting approval</p>
          </div>
        </section>

        {/* Real-time Stock Monitor */}
        <section className="stock-monitor">
          <h2>Live Stock Monitor</h2>

          <div className="connection-status">
            <span className={connected ? 'online-dot' : 'offline-dot'}></span>
            {connected ? 'Socket.io Connected' : 'Socket.io Disconnected'}
          </div>

          <div className="stock-details">
            <div>
              <p>Item ID</p>
              <h3>{itemId}</h3>
            </div>

            <div>
              <p>Store ID</p>
              <h3>{siteId}</h3>
            </div>

            <div>
              <p>Stock on Hand</p>
              <h2>{stock}</h2>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="movement-form">
            <h3>Add Stock Movement</h3>

            <label>Item ID</label>
            <input
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              required
            />

            <label>Store ID</label>
            <input
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              required
            />

            <label>Quantity (+ for stock in, - for stock out)</label>
            <input
              type="number"
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />

            <label>Actor</label>
            <input
              value={actor}
              onChange={(e) => setActor(e.target.value)}
              required
            />

            <button type="submit">Add Movement</button>
          </form>

          <p className="status-message">{message}</p>
        </section>

        <section className="inventory-section">
          <h2>Inventory Core - Phase 1</h2>

          <div className="modules">
            <div className="module">
              <h3>Product Management</h3>
              <p>Manage products, styles, colours and sizes.</p>
            </div>

            <div className="module">
              <h3>Store Management</h3>
              <p>Manage multiple stores and godowns.</p>
            </div>

            <div className="module">
              <h3>Stock Transfers</h3>
              <p>Track inventory transfers between locations.</p>
            </div>

            <div className="module">
              <h3>Purchase Orders</h3>
              <p>Manage purchase orders and stock receiving.</p>
            </div>
          </div>
        </section>

        <footer>
          <p>StockRoom Inventory Management © 2026</p>
          <p>Powered by React 18 + TypeScript</p>
        </footer>
      </main>
    </div>
  );
}

export default App;
