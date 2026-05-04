import { useEffect, useState } from "react";
import "./index.css";

type UserRole = "admin" | "caixa" | "estoque" | "financeiro";

type Page =
  | "dashboard"
  | "pdv"
  | "produtos"
  | "estoque"
  | "financeiro"
  | "caixa"
  | "usuarios"
  | "configuracoes";

type PaymentMethod = "dinheiro" | "pix" | "credito" | "debito" | "voucher";

type User = {
  name: string;
  email: string;
  role: UserRole;
};

type Product = {
  id: string;
  name: string;
  barcode: string;
  category: string;
  costPrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  active: boolean;
};

type CartItem = {
  productId: string;
  name: string;
  barcode: string;
  quantity: number;
  unitPrice: number;
  discount: number;
};

type Sale = {
  id: string;
  items: CartItem[];
  paymentMethod: PaymentMethod;
  totalGross: number;
  totalDiscount: number;
  totalNet: number;
  createdAt: string;
};

type CashMovementType = "abertura" | "sangria" | "suprimento" | "fechamento";

type CashMovement = {
  id: string;
  type: CashMovementType;
  amount: number;
  description: string;
  createdAt: string;
};



type CashSession = {
  id: string;
  status: "aberto" | "fechado";
  openedAt: string;
  closedAt?: string;
  openingAmount: number;
  closingAmount?: number;
  movements: CashMovement[];
};

type StockMovementType = "entrada" | "saida" | "ajuste" | "venda";

type StockMovement = {
  id: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  createdAt: string;
};

const STORAGE_PRODUCTS_KEY = "pdv_products";
const STORAGE_SALES_KEY = "pdv_sales";
const STORAGE_CASH_SESSIONS_KEY = "pdv_cash_sessions";
const STORAGE_STOCK_MOVEMENTS_KEY = "pdv_stock_movements";

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const savedData = localStorage.getItem(key);

    if (!savedData) {
      return fallback;
    }

    return JSON.parse(savedData) as T;
  } catch {
    return fallback;
  }
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");

  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage<Product[]>(STORAGE_PRODUCTS_KEY, [])
  );

  const [sales, setSales] = useState<Sale[]>(() =>
    loadFromStorage<Sale[]>(STORAGE_SALES_KEY, [])
  );

  const [cashSessions, setCashSessions] = useState<CashSession[]>(() =>
    loadFromStorage<CashSession[]>(STORAGE_CASH_SESSIONS_KEY, [])
  );

  const [stockMovements, setStockMovements] = useState<StockMovement[]>(() =>
    loadFromStorage<StockMovement[]>(STORAGE_STOCK_MOVEMENTS_KEY, [])
  );

  const activeCashSession = cashSessions.find(
    (cashSession) => cashSession.status === "aberto"
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SALES_KEY, JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_CASH_SESSIONS_KEY,
      JSON.stringify(cashSessions)
    );
  }, [cashSessions]);


  useEffect(() => {
    localStorage.setItem(
      STORAGE_STOCK_MOVEMENTS_KEY,
      JSON.stringify(stockMovements)
    );
  }, [stockMovements]);

  function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setUser({
      name: "Antonio",
      email: "admin@pdv.com",
      role: "admin",
    });
  }

  function handleLogout() {
    setUser(null);
    setCurrentPage("dashboard");
  }

  function handleCreateProduct(product: Omit<Product, "id" | "active">) {
    const newProduct: Product = {
      id: crypto.randomUUID(),
      active: true,
      ...product,
    };

    setProducts((currentProducts) => [newProduct, ...currentProducts]);
  }

  function handleDeleteProduct(productId: string) {
    const confirmDelete = confirm("Deseja realmente remover este produto?");

    if (!confirmDelete) {
      return;
    }

    setProducts((currentProducts) =>
      currentProducts.filter((product) => product.id !== productId)
    );
  }

  function handleFinishSale(newSale: Sale) {
    const newStockMovements: StockMovement[] = [];

    const updatedProducts = products.map((product) => {
      const soldItem = newSale.items.find(
        (item) => item.productId === product.id
      );

      if (!soldItem) {
        return product;
      }

      const previousStock = product.stock;
      const newStock = product.stock - soldItem.quantity;

      newStockMovements.push({
        id: crypto.randomUUID(),
        productId: product.id,
        productName: product.name,
        type: "venda",
        quantity: soldItem.quantity,
        previousStock,
        newStock,
        reason: `Venda ${newSale.id}`,
        createdAt: newSale.createdAt,
      });

      return {
        ...product,
        stock: newStock,
      };
    });

    setProducts(updatedProducts);
    setSales((currentSales) => [newSale, ...currentSales]);
    setStockMovements((currentMovements) => [
      ...newStockMovements,
      ...currentMovements,
    ]);
  }

  function handleOpenCash(openingAmount: number) {
    if (activeCashSession) {
      alert("Já existe um caixa aberto.");
      return;
    }

    const now = new Date().toISOString();

    const newCashSession: CashSession = {
      id: crypto.randomUUID(),
      status: "aberto",
      openedAt: now,
      openingAmount,
      movements: [
        {
          id: crypto.randomUUID(),
          type: "abertura",
          amount: openingAmount,
          description: "Abertura de caixa",
          createdAt: now,
        },
      ],
    };

    setCashSessions((currentSessions) => [newCashSession, ...currentSessions]);
  }

  function handleAddCashMovement(
    type: "sangria" | "suprimento",
    amount: number,
    description: string
  ) {
    if (!activeCashSession) {
      alert("Abra o caixa antes de lançar movimentações.");
      return;
    }

    const newMovement: CashMovement = {
      id: crypto.randomUUID(),
      type,
      amount,
      description,
      createdAt: new Date().toISOString(),
    };

    setCashSessions((currentSessions) =>
      currentSessions.map((cashSession) =>
        cashSession.id === activeCashSession.id
          ? {
            ...cashSession,
            movements: [newMovement, ...cashSession.movements],
          }
          : cashSession
      )
    );
  }

  function handleCloseCash(closingAmount: number) {
    if (!activeCashSession) {
      alert("Não existe caixa aberto.");
      return;
    }

    const now = new Date().toISOString();

    const closingMovement: CashMovement = {
      id: crypto.randomUUID(),
      type: "fechamento",
      amount: closingAmount,
      description: "Fechamento de caixa",
      createdAt: now,
    };
    function handleStockMovement(
      productId: string,
      type: "entrada" | "saida" | "ajuste",
      quantity: number,
      reason: string
    ) {
      const product = products.find((item) => item.id === productId);

      if (!product) {
        alert("Produto não encontrado.");
        return;
      }

      if (quantity < 0) {
        alert("A quantidade não pode ser negativa.");
        return;
      }

      const previousStock = product.stock;
      let newStock = product.stock;

      if (type === "entrada") {
        newStock = previousStock + quantity;
      }

      if (type === "saida") {
        if (quantity > previousStock) {
          alert("A saída não pode ser maior que o estoque atual.");
          return;
        }

        newStock = previousStock - quantity;
      }

      if (type === "ajuste") {
        newStock = quantity;
      }

      const newMovement: StockMovement = {
        id: crypto.randomUUID(),
        productId: product.id,
        productName: product.name,
        type,
        quantity,
        previousStock,
        newStock,
        reason: reason || formatStockMovementType(type),
        createdAt: new Date().toISOString(),
      };

      setProducts((currentProducts) =>
        currentProducts.map((item) =>
          item.id === productId ? { ...item, stock: newStock } : item
        )
      );

      setStockMovements((currentMovements) => [
        newMovement,
        ...currentMovements,
      ]);
    }

    setCashSessions((currentSessions) =>
      currentSessions.map((cashSession) =>
        cashSession.id === activeCashSession.id
          ? {
            ...cashSession,
            status: "fechado",
            closedAt: now,
            closingAmount,
            movements: [closingMovement, ...cashSession.movements],
          }
          : cashSession
      )
    );
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <main className="app-shell">
      <Sidebar currentPage={currentPage} onChangePage={setCurrentPage} />

      <section className="content">
        <Topbar
          user={user}
          title={getPageTitle(currentPage)}
          onLogout={handleLogout}
        />

        {currentPage === "dashboard" && (
          <Dashboard
            products={products}
            sales={sales}
            activeCashSession={activeCashSession}
            onOpenPdv={() => setCurrentPage("pdv")}
          />
        )}

        {currentPage === "produtos" && (
          <ProductsPage
            products={products}
            onCreateProduct={handleCreateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {currentPage === "pdv" && (
          <PdvPage
            products={products}
            activeCashSession={activeCashSession}
            onFinishSale={handleFinishSale}
          />
        )}

        {currentPage === "estoque" && (
          <StockPage
            products={products}
            stockMovements={stockMovements}
            onStockMovement={handleStockMovement}
          />
        )}

        {currentPage === "financeiro" && <FinancialPage sales={sales} />}

        {currentPage === "caixa" && (
          <CashierPage
            sales={sales}
            cashSessions={cashSessions}
            activeCashSession={activeCashSession}
            onOpenCash={handleOpenCash}
            onAddCashMovement={handleAddCashMovement}
            onCloseCash={handleCloseCash}
          />
        )}

        {currentPage === "usuarios" && (
          <ComingSoon
            title="Usuários"
            description="Aqui teremos permissões por perfil: admin, caixa, estoque e financeiro."
          />
        )}

        {currentPage === "configuracoes" && (
          <ComingSoon
            title="Configurações"
            description="Aqui teremos dados da empresa, fiscal, Pix e preferências do sistema."
          />
        )}
      </section>
    </main>
  );
}

function LoginScreen({
  onLogin,
}: {
  onLogin: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-box">
          <span className="brand-icon">🛒</span>
          <div>
            <h1>PDV Gestor</h1>
            <p>Sistema de vendas, estoque e caixa</p>
          </div>
        </div>

        <form onSubmit={onLogin} className="login-form">
          <label>
            E-mail
            <input type="email" defaultValue="admin@pdv.com" />
          </label>

          <label>
            Senha
            <input type="password" defaultValue="123456" />
          </label>

          <button type="submit">Entrar no sistema</button>
        </form>

        <p className="login-hint">Acesso de teste: admin@pdv.com / 123456</p>
      </section>
    </main>
  );
}

function Sidebar({
  currentPage,
  onChangePage,
}: {
  currentPage: Page;
  onChangePage: (page: Page) => void;
}) {
  const menuItems: { label: string; page: Page }[] = [
    { label: "Dashboard", page: "dashboard" },
    { label: "PDV / Vendas", page: "pdv" },
    { label: "Produtos", page: "produtos" },
    { label: "Estoque", page: "estoque" },
    { label: "Financeiro", page: "financeiro" },
    { label: "Caixa", page: "caixa" },
    { label: "Usuários", page: "usuarios" },
    { label: "Configurações", page: "configuracoes" },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span>🛒</span>
        <div>
          <strong>PDV Gestor</strong>
          <small>Controle comercial</small>
        </div>
      </div>

      <nav className="menu">
        {menuItems.map((item) => (
          <button
            key={item.page}
            className={currentPage === item.page ? "active" : ""}
            onClick={() => onChangePage(item.page)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}

function Topbar({
  user,
  title,
  onLogout,
}: {
  user: User;
  title: string;
  onLogout: () => void;
}) {
  return (
    <header className="topbar">
      <div>
        <h2>{title}</h2>
        <p>
          Bem-vindo, {user.name}. Perfil: {user.role}
        </p>
      </div>

      <button className="logout-button" onClick={onLogout}>
        Sair
      </button>
    </header>
  );
}

function Dashboard({
  products,
  sales,
  activeCashSession,
  onOpenPdv,
}: {
  products: Product[];
  sales: Sale[];
  activeCashSession?: CashSession;
  onOpenPdv: () => void;
}) {
  const today = new Date().toISOString().slice(0, 10);

  const todaySales = sales.filter(
    (sale) => sale.createdAt.slice(0, 10) === today
  );

  const todayTotal = todaySales.reduce((sum, sale) => sum + sale.totalNet, 0);

  const activeProducts = products.filter((product) => product.active).length;

  const lowStockProducts = products.filter(
    (product) => product.stock <= product.minStock
  ).length;

  return (
    <>
      <section className="cards-grid">
        <InfoCard
          title="Vendas hoje"
          value={formatCurrency(todayTotal)}
          description={`${todaySales.length} venda(s) no dia`}
        />
        <InfoCard
          title="Produtos ativos"
          value={String(activeProducts)}
          description="Itens cadastrados"
        />
        <InfoCard
          title="Estoque baixo"
          value={String(lowStockProducts)}
          description="Produtos em alerta"
        />
        <InfoCard
          title="Caixa atual"
          value={activeCashSession ? "Aberto" : "Fechado"}
          description={
            activeCashSession
              ? `Aberto em ${formatDate(activeCashSession.openedAt)}`
              : "Abra o caixa para vender"
          }
        />
      </section>

      <section className="panel">
        <div>
          <h3>PDV em funcionamento</h3>
          <p>
            O sistema já cadastra produtos, realiza vendas, baixa estoque,
            controla caixa, sangria e suprimento.
          </p>
        </div>

        <button className="primary-action" onClick={onOpenPdv}>
          Abrir PDV
        </button>
      </section>
    </>
  );
}

function ProductsPage({
  products,
  onCreateProduct,
  onDeleteProduct,
}: {
  products: Product[];
  onCreateProduct: (product: Omit<Product, "id" | "active">) => void;
  onDeleteProduct: (productId: string) => void;
}) {
  const [form, setForm] = useState({
    name: "",
    barcode: "",
    category: "",
    costPrice: "",
    salePrice: "",
    stock: "",
    minStock: "",
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name || !form.salePrice) {
      alert("Informe pelo menos o nome e o preço de venda.");
      return;
    }

    onCreateProduct({
      name: form.name,
      barcode: form.barcode,
      category: form.category || "Geral",
      costPrice: Number(form.costPrice || 0),
      salePrice: Number(form.salePrice || 0),
      stock: Number(form.stock || 0),
      minStock: Number(form.minStock || 0),
    });

    setForm({
      name: "",
      barcode: "",
      category: "",
      costPrice: "",
      salePrice: "",
      stock: "",
      minStock: "",
    });
  }

  return (
    <section className="page-grid">
      <form className="form-card" onSubmit={handleSubmit}>
        <h3>Cadastrar produto</h3>

        <label>
          Nome do produto
          <input
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Ex: Camiseta, arroz, boné..."
          />
        </label>

        <label>
          Código de barras
          <input
            value={form.barcode}
            onChange={(event) =>
              setForm({ ...form, barcode: event.target.value })
            }
            placeholder="Ex: 7890000000000"
          />
        </label>

        <label>
          Categoria
          <input
            value={form.category}
            onChange={(event) =>
              setForm({ ...form, category: event.target.value })
            }
            placeholder="Ex: Alimentos, roupas..."
          />
        </label>

        <div className="two-columns">
          <label>
            Preço de custo
            <input
              type="number"
              step="0.01"
              value={form.costPrice}
              onChange={(event) =>
                setForm({ ...form, costPrice: event.target.value })
              }
            />
          </label>

          <label>
            Preço de venda
            <input
              type="number"
              step="0.01"
              value={form.salePrice}
              onChange={(event) =>
                setForm({ ...form, salePrice: event.target.value })
              }
            />
          </label>
        </div>

        <div className="two-columns">
          <label>
            Estoque atual
            <input
              type="number"
              value={form.stock}
              onChange={(event) =>
                setForm({ ...form, stock: event.target.value })
              }
            />
          </label>

          <label>
            Estoque mínimo
            <input
              type="number"
              value={form.minStock}
              onChange={(event) =>
                setForm({ ...form, minStock: event.target.value })
              }
            />
          </label>
        </div>

        <button type="submit" className="primary-action">
          Salvar produto
        </button>
      </form>

      <ProductsTable products={products} onDeleteProduct={onDeleteProduct} />
    </section>
  );
}

function ProductsTable({
  products,
  onDeleteProduct,
}: {
  products: Product[];
  onDeleteProduct: (productId: string) => void;
}) {
  return (
    <section className="table-card">
      <div className="table-header">
        <div>
          <h3>Produtos cadastrados</h3>
          <p>{products.length} produto(s) no sistema</p>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="empty-state">Nenhum produto cadastrado ainda.</div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Categoria</th>
                <th>Venda</th>
                <th>Estoque</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <strong>{product.name}</strong>
                    <small>{product.barcode || "Sem código"}</small>
                  </td>
                  <td>{product.category}</td>
                  <td>{formatCurrency(product.salePrice)}</td>
                  <td>{product.stock}</td>
                  <td>
                    {product.stock <= product.minStock ? (
                      <span className="badge danger">Estoque baixo</span>
                    ) : (
                      <span className="badge success">Normal</span>
                    )}
                  </td>
                  <td>
                    <button
                      className="danger-button"
                      onClick={() => onDeleteProduct(product.id)}
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function PdvPage({
  products,
  activeCashSession,
  onFinishSale,
}: {
  products: Product[];
  activeCashSession?: CashSession;
  onFinishSale: (sale: Sale) => void;
}) {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("dinheiro");

  if (!activeCashSession) {
    return (
      <section className="panel">
        <div>
          <h3>Caixa fechado</h3>
          <p>Para realizar vendas, primeiro abra o caixa na página Caixa.</p>
        </div>
      </section>
    );
  }

  const availableProducts = products.filter((product) => product.active);

  const filteredProducts = availableProducts.filter((product) => {
    const term = search.toLowerCase().trim();

    if (!term) {
      return true;
    }

    return (
      product.name.toLowerCase().includes(term) ||
      product.barcode.toLowerCase().includes(term) ||
      product.category.toLowerCase().includes(term)
    );
  });

  const totalGross = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  const totalDiscount = cart.reduce((sum, item) => sum + item.discount, 0);

  const totalNet = Math.max(totalGross - totalDiscount, 0);

  function addToCart(product: Product) {
    if (product.stock <= 0) {
      alert("Produto sem estoque.");
      return;
    }

    const existingItem = cart.find((item) => item.productId === product.id);

    if (existingItem) {
      if (existingItem.quantity + 1 > product.stock) {
        alert("Quantidade maior que o estoque disponível.");
        return;
      }

      setCart((currentCart) =>
        currentCart.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );

      return;
    }

    setCart((currentCart) => [
      ...currentCart,
      {
        productId: product.id,
        name: product.name,
        barcode: product.barcode,
        quantity: 1,
        unitPrice: product.salePrice,
        discount: 0,
      },
    ]);
  }

  function updateQuantity(productId: string, quantity: number) {
    const product = products.find((item) => item.id === productId);

    if (!product) {
      return;
    }

    if (quantity < 1) {
      return;
    }

    if (quantity > product.stock) {
      alert("Quantidade maior que o estoque disponível.");
      return;
    }

    setCart((currentCart) =>
      currentCart.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  }

  function updateDiscount(productId: string, discount: number) {
    if (discount < 0) {
      return;
    }

    setCart((currentCart) =>
      currentCart.map((item) =>
        item.productId === productId ? { ...item, discount } : item
      )
    );
  }

  function removeFromCart(productId: string) {
    setCart((currentCart) =>
      currentCart.filter((item) => item.productId !== productId)
    );
  }

  function finishSale() {
    if (cart.length === 0) {
      alert("Adicione pelo menos um produto ao carrinho.");
      return;
    }

    const newSale: Sale = {
      id: crypto.randomUUID(),
      items: cart,
      paymentMethod,
      totalGross,
      totalDiscount,
      totalNet,
      createdAt: new Date().toISOString(),
    };

    onFinishSale(newSale);
    setCart([]);
    setSearch("");

    alert("Venda finalizada com sucesso!");
  }

  return (
    <section className="pdv-grid">
      <section className="pdv-products">
        <div className="search-box">
          <label>
            Buscar produto
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Digite nome, categoria ou código de barras"
              autoFocus
            />
          </label>
        </div>

        <div className="product-list">
          {filteredProducts.length === 0 ? (
            <div className="empty-state">Nenhum produto encontrado.</div>
          ) : (
            filteredProducts.map((product) => (
              <button
                key={product.id}
                className="product-sale-card"
                onClick={() => addToCart(product)}
                disabled={product.stock <= 0}
              >
                <div>
                  <strong>{product.name}</strong>
                  <small>{product.category}</small>
                  <small>{product.barcode || "Sem código"}</small>
                </div>

                <div>
                  <strong>{formatCurrency(product.salePrice)}</strong>
                  <span>Estoque: {product.stock}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <section className="cart-card">
        <div className="cart-header">
          <div>
            <h3>Carrinho</h3>
            <p>{cart.length} item(ns)</p>
          </div>

          <button className="danger-button" onClick={() => setCart([])}>
            Limpar
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="empty-state">Nenhum item no carrinho.</div>
        ) : (
          <div className="cart-items">
            {cart.map((item) => (
              <article className="cart-item" key={item.productId}>
                <div className="cart-item-title">
                  <strong>{item.name}</strong>
                  <small>{formatCurrency(item.unitPrice)} cada</small>
                </div>

                <div className="cart-controls">
                  <label>
                    Qtd.
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(event) =>
                        updateQuantity(
                          item.productId,
                          Number(event.target.value)
                        )
                      }
                    />
                  </label>

                  <label>
                    Desc.
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.discount}
                      onChange={(event) =>
                        updateDiscount(
                          item.productId,
                          Number(event.target.value)
                        )
                      }
                    />
                  </label>

                  <button
                    className="danger-button"
                    onClick={() => removeFromCart(item.productId)}
                  >
                    X
                  </button>
                </div>

                <strong className="item-total">
                  {formatCurrency(item.unitPrice * item.quantity - item.discount)}
                </strong>
              </article>
            ))}
          </div>
        )}

        <div className="payment-box">
          <h4>Forma de pagamento</h4>

          <div className="payment-options">
            <button
              className={paymentMethod === "dinheiro" ? "active" : ""}
              onClick={() => setPaymentMethod("dinheiro")}
            >
              Dinheiro
            </button>

            <button
              className={paymentMethod === "pix" ? "active" : ""}
              onClick={() => setPaymentMethod("pix")}
            >
              Pix
            </button>

            <button
              className={paymentMethod === "credito" ? "active" : ""}
              onClick={() => setPaymentMethod("credito")}
            >
              Crédito
            </button>

            <button
              className={paymentMethod === "debito" ? "active" : ""}
              onClick={() => setPaymentMethod("debito")}
            >
              Débito
            </button>

            <button
              className={paymentMethod === "voucher" ? "active" : ""}
              onClick={() => setPaymentMethod("voucher")}
            >
              Voucher
            </button>
          </div>
        </div>

        <div className="totals-box">
          <div>
            <span>Subtotal</span>
            <strong>{formatCurrency(totalGross)}</strong>
          </div>

          <div>
            <span>Descontos</span>
            <strong>{formatCurrency(totalDiscount)}</strong>
          </div>

          <div className="grand-total">
            <span>Total</span>
            <strong>{formatCurrency(totalNet)}</strong>
          </div>
        </div>

        <button className="finish-sale-button" onClick={finishSale}>
          Finalizar venda
        </button>
      </section>
    </section>
  );
}

function StockPage({
  products,
  stockMovements,
  onStockMovement,
}: {
  products: Product[];
  stockMovements: StockMovement[];
  onStockMovement: (
    productId: string,
    type: "entrada" | "saida" | "ajuste",
    quantity: number,
    reason: string
  ) => void;
}) {
  const [selectedProductId, setSelectedProductId] = useState("");
  const [movementType, setMovementType] =
    useState<"entrada" | "saida" | "ajuste">("entrada");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  function submitStockMovement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedProductId) {
      alert("Selecione um produto.");
      return;
    }

    const numericQuantity = Number(quantity || 0);

    if (numericQuantity < 0) {
      alert("Informe uma quantidade válida.");
      return;
    }

    if (movementType !== "ajuste" && numericQuantity <= 0) {
      alert("Para entrada ou saída, informe valor maior que zero.");
      return;
    }

    onStockMovement(
      selectedProductId,
      movementType,
      numericQuantity,
      reason
    );

    setQuantity("");
    setReason("");
  }

  return (
    <section className="stock-grid">
      <section className="table-card">
        <div className="table-header">
          <div>
            <h3>Controle de estoque</h3>
            <p>Entrada, saída e ajuste manual de produtos.</p>
          </div>
        </div>

        <form className="stock-form" onSubmit={submitStockMovement}>
          <label>
            Produto
            <select
              value={selectedProductId}
              onChange={(event) => setSelectedProductId(event.target.value)}
            >
              <option value="">Selecione um produto</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — estoque atual: {product.stock}
                </option>
              ))}
            </select>
          </label>

          <label>
            Tipo de movimentação
            <select
              value={movementType}
              onChange={(event) =>
                setMovementType(
                  event.target.value as "entrada" | "saida" | "ajuste"
                )
              }
            >
              <option value="entrada">Entrada</option>
              <option value="saida">Saída manual</option>
              <option value="ajuste">Ajuste de estoque</option>
            </select>
          </label>

          <label>
            {movementType === "ajuste"
              ? "Novo estoque"
              : "Quantidade"}
            <input
              type="number"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder={
                movementType === "ajuste"
                  ? "Ex: 25"
                  : "Ex: 10"
              }
            />
          </label>

          <label>
            Motivo
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Ex: Compra, perda, devolução, conferência..."
            />
          </label>

          <button className="primary-action" type="submit">
            Registrar movimentação
          </button>
        </form>
      </section>

      <section className="table-card">
        <div className="table-header">
          <div>
            <h3>Produtos em estoque</h3>
            <p>{products.length} produto(s) cadastrado(s)</p>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="empty-state">Nenhum produto cadastrado.</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th>Atual</th>
                  <th>Mínimo</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <strong>{product.name}</strong>
                      <small>{product.barcode || "Sem código"}</small>
                    </td>
                    <td>{product.category}</td>
                    <td>{product.stock}</td>
                    <td>{product.minStock}</td>
                    <td>
                      {product.stock <= product.minStock ? (
                        <span className="badge danger">Estoque baixo</span>
                      ) : (
                        <span className="badge success">Normal</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="table-card full-width">
        <div className="table-header">
          <div>
            <h3>Histórico de movimentações</h3>
            <p>{stockMovements.length} movimentação(ões)</p>
          </div>
        </div>

        {stockMovements.length === 0 ? (
          <div className="empty-state">
            Nenhuma movimentação registrada ainda.
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Produto</th>
                  <th>Tipo</th>
                  <th>Qtd.</th>
                  <th>Antes</th>
                  <th>Depois</th>
                  <th>Motivo</th>
                </tr>
              </thead>

              <tbody>
                {stockMovements.map((movement) => (
                  <tr key={movement.id}>
                    <td>{formatDate(movement.createdAt)}</td>
                    <td>{movement.productName}</td>
                    <td>{formatStockMovementType(movement.type)}</td>
                    <td>{movement.quantity}</td>
                    <td>{movement.previousStock}</td>
                    <td>
                      <strong>{movement.newStock}</strong>
                    </td>
                    <td>{movement.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}

function FinancialPage({ sales }: { sales: Sale[] }) {
  const totalSales = sales.reduce((sum, sale) => sum + sale.totalNet, 0);

  const pixTotal = getTotalByPayment(sales, "pix");
  const moneyTotal = getTotalByPayment(sales, "dinheiro");
  const creditTotal = getTotalByPayment(sales, "credito");
  const debitTotal = getTotalByPayment(sales, "debito");
  const voucherTotal = getTotalByPayment(sales, "voucher");

  return (
    <>
      <section className="cards-grid">
        <InfoCard
          title="Total vendido"
          value={formatCurrency(totalSales)}
          description={`${sales.length} venda(s)`}
        />
        <InfoCard
          title="Pix"
          value={formatCurrency(pixTotal)}
          description="Recebido via Pix"
        />
        <InfoCard
          title="Cartão"
          value={formatCurrency(creditTotal + debitTotal)}
          description="Crédito e débito"
        />
        <InfoCard
          title="Dinheiro"
          value={formatCurrency(moneyTotal)}
          description="Recebido em espécie"
        />
      </section>

      <section className="table-card">
        <div className="table-header">
          <div>
            <h3>Resumo por forma de pagamento</h3>
            <p>Primeira versão do financeiro.</p>
          </div>
        </div>

        <div className="payment-summary">
          <div>
            <span>Dinheiro</span>
            <strong>{formatCurrency(moneyTotal)}</strong>
          </div>
          <div>
            <span>Pix</span>
            <strong>{formatCurrency(pixTotal)}</strong>
          </div>
          <div>
            <span>Crédito</span>
            <strong>{formatCurrency(creditTotal)}</strong>
          </div>
          <div>
            <span>Débito</span>
            <strong>{formatCurrency(debitTotal)}</strong>
          </div>
          <div>
            <span>Voucher</span>
            <strong>{formatCurrency(voucherTotal)}</strong>
          </div>
        </div>
      </section>
    </>
  );
}

function CashierPage({
  sales,
  cashSessions,
  activeCashSession,
  onOpenCash,
  onAddCashMovement,
  onCloseCash,
}: {
  sales: Sale[];
  cashSessions: CashSession[];
  activeCashSession?: CashSession;
  onOpenCash: (openingAmount: number) => void;
  onAddCashMovement: (
    type: "sangria" | "suprimento",
    amount: number,
    description: string
  ) => void;
  onCloseCash: (closingAmount: number) => void;
}) {
  const [openingAmount, setOpeningAmount] = useState("");
  const [movementType, setMovementType] =
    useState<"sangria" | "suprimento">("suprimento");
  const [movementAmount, setMovementAmount] = useState("");
  const [movementDescription, setMovementDescription] = useState("");
  const [closingAmount, setClosingAmount] = useState("");

  const activeCashSales = activeCashSession
    ? sales.filter((sale) => sale.createdAt >= activeCashSession.openedAt)
    : [];

  const moneySalesTotal = activeCashSales
    .filter((sale) => sale.paymentMethod === "dinheiro")
    .reduce((sum, sale) => sum + sale.totalNet, 0);

  const cashSupplyTotal =
    activeCashSession?.movements
      .filter((movement) => movement.type === "suprimento")
      .reduce((sum, movement) => sum + movement.amount, 0) || 0;

  const cashWithdrawTotal =
    activeCashSession?.movements
      .filter((movement) => movement.type === "sangria")
      .reduce((sum, movement) => sum + movement.amount, 0) || 0;

  const expectedCash =
    (activeCashSession?.openingAmount || 0) +
    moneySalesTotal +
    cashSupplyTotal -
    cashWithdrawTotal;

  function submitOpenCash(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(openingAmount || 0);

    onOpenCash(amount);
    setOpeningAmount("");
  }

  function submitMovement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(movementAmount || 0);

    if (amount <= 0) {
      alert("Informe um valor maior que zero.");
      return;
    }

    onAddCashMovement(
      movementType,
      amount,
      movementDescription || formatCashMovementType(movementType)
    );

    setMovementAmount("");
    setMovementDescription("");
  }

  function submitCloseCash(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(closingAmount || 0);

    const confirmClose = confirm(
      `Deseja fechar o caixa com ${formatCurrency(amount)}?`
    );

    if (!confirmClose) {
      return;
    }

    onCloseCash(amount);
    setClosingAmount("");
  }

  return (
    <section className="cashier-grid">
      <section className="table-card">
        <div className="table-header">
          <div>
            <h3>Caixa</h3>
            <p>
              Status:{" "}
              <strong>{activeCashSession ? "Aberto" : "Fechado"}</strong>
            </p>
          </div>
        </div>

        {!activeCashSession ? (
          <form className="cash-form" onSubmit={submitOpenCash}>
            <h4>Abrir caixa</h4>

            <label>
              Valor inicial para troco
              <input
                type="number"
                step="0.01"
                value={openingAmount}
                onChange={(event) => setOpeningAmount(event.target.value)}
                placeholder="Ex: 100.00"
              />
            </label>

            <button className="primary-action" type="submit">
              Abrir caixa
            </button>
          </form>
        ) : (
          <>
            <section className="cards-grid cashier-cards">
              <InfoCard
                title="Valor inicial"
                value={formatCurrency(activeCashSession.openingAmount)}
                description="Troco informado na abertura"
              />
              <InfoCard
                title="Vendas em dinheiro"
                value={formatCurrency(moneySalesTotal)}
                description="Desde a abertura"
              />
              <InfoCard
                title="Sangrias"
                value={formatCurrency(cashWithdrawTotal)}
                description="Retiradas do caixa"
              />
              <InfoCard
                title="Dinheiro esperado"
                value={formatCurrency(expectedCash)}
                description="Valor físico esperado"
              />
            </section>

            <form className="cash-form" onSubmit={submitMovement}>
              <h4>Sangria ou suprimento</h4>

              <label>
                Tipo
                <select
                  value={movementType}
                  onChange={(event) =>
                    setMovementType(
                      event.target.value as "sangria" | "suprimento"
                    )
                  }
                >
                  <option value="suprimento">Suprimento</option>
                  <option value="sangria">Sangria</option>
                </select>
              </label>

              <label>
                Valor
                <input
                  type="number"
                  step="0.01"
                  value={movementAmount}
                  onChange={(event) => setMovementAmount(event.target.value)}
                  placeholder="Ex: 50.00"
                />
              </label>

              <label>
                Descrição
                <input
                  value={movementDescription}
                  onChange={(event) =>
                    setMovementDescription(event.target.value)
                  }
                  placeholder="Ex: Retirada para depósito"
                />
              </label>

              <button className="primary-action" type="submit">
                Lançar movimentação
              </button>
            </form>

            <form
              className="cash-form close-cash-form"
              onSubmit={submitCloseCash}
            >
              <h4>Fechar caixa</h4>

              <label>
                Valor contado no caixa
                <input
                  type="number"
                  step="0.01"
                  value={closingAmount}
                  onChange={(event) => setClosingAmount(event.target.value)}
                  placeholder="Ex: 250.00"
                />
              </label>

              <button className="danger-button" type="submit">
                Fechar caixa
              </button>
            </form>
          </>
        )}
      </section>

      <section className="table-card">
        <div className="table-header">
          <div>
            <h3>Movimentações</h3>
            <p>Histórico do caixa atual ou último caixa.</p>
          </div>
        </div>

        {cashSessions.length === 0 ? (
          <div className="empty-state">Nenhum caixa aberto ainda.</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th>Descrição</th>
                  <th>Valor</th>
                </tr>
              </thead>

              <tbody>
                {(activeCashSession || cashSessions[0]).movements.map(
                  (movement) => (
                    <tr key={movement.id}>
                      <td>{formatDate(movement.createdAt)}</td>
                      <td>{formatCashMovementType(movement.type)}</td>
                      <td>{movement.description}</td>
                      <td>
                        <strong>{formatCurrency(movement.amount)}</strong>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="table-card full-width">
        <div className="table-header">
          <div>
            <h3>Histórico de vendas do caixa</h3>
            <p>{sales.length} venda(s) registrada(s)</p>
          </div>
        </div>

        {sales.length === 0 ? (
          <div className="empty-state">Nenhuma venda registrada ainda.</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Itens</th>
                  <th>Pagamento</th>
                  <th>Desconto</th>
                  <th>Total</th>
                </tr>
              </thead>

              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{formatDate(sale.createdAt)}</td>
                    <td>{sale.items.length}</td>
                    <td>{formatPaymentMethod(sale.paymentMethod)}</td>
                    <td>{formatCurrency(sale.totalDiscount)}</td>
                    <td>
                      <strong>{formatCurrency(sale.totalNet)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}

function ComingSoon({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="panel">
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </section>
  );
}

function InfoCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <article className="info-card">
      <p>{title}</p>
      <strong>{value}</strong>
      <span>{description}</span>
    </article>
  );
}

function getTotalByPayment(sales: Sale[], paymentMethod: PaymentMethod) {
  return sales
    .filter((sale) => sale.paymentMethod === paymentMethod)
    .reduce((sum, sale) => sum + sale.totalNet, 0);
}

function getPageTitle(page: Page) {
  const titles: Record<Page, string> = {
    dashboard: "Dashboard",
    pdv: "PDV / Vendas",
    produtos: "Produtos",
    estoque: "Estoque",
    financeiro: "Financeiro",
    caixa: "Caixa",
    usuarios: "Usuários",
    configuracoes: "Configurações",
  };

  return titles[page];
}

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("pt-BR");
}

function formatPaymentMethod(paymentMethod: PaymentMethod) {
  const methods: Record<PaymentMethod, string> = {
    dinheiro: "Dinheiro",
    pix: "Pix",
    credito: "Cartão de crédito",
    debito: "Cartão de débito",
    voucher: "Voucher",
  };

  return methods[paymentMethod];
}

function formatCashMovementType(type: CashMovementType) {
  const types: Record<CashMovementType, string> = {
    abertura: "Abertura",
    sangria: "Sangria",
    suprimento: "Suprimento",
    fechamento: "Fechamento",
  };

  return types[type];
}

function formatStockMovementType(type: StockMovementType) {
  const types: Record<StockMovementType, string> = {
    entrada: "Entrada",
    saida: "Saída",
    ajuste: "Ajuste",
    venda: "Venda",
  };

  return types[type];
}

export default App;