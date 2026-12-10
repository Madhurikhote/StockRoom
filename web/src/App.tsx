
import './App.css'

function App() {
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
  )
}

export default App
