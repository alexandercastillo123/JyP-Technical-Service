import React, { useState, useEffect, useCallback } from 'react';
import { mockDb } from './data/mock/mockDatabase';
import {
  UserEntity,
  ServiceRequest,
  ServiceStatus,
  Product,
  CartItem,
  Order,
  OrderStatus,
  CheckoutResult,
} from './domain/types';
import { isViewAllowedForRole } from './domain/navigation';
import { Sidebar } from './presentation/components/Sidebar';
import { Topbar } from './presentation/components/Topbar';
import { AssignTechModal } from './presentation/components/AssignTechModal';
import { NewProductModal } from './presentation/components/NewProductModal';
import type { AdminCancellationItem, AdminMetricsSnapshot } from './presentation/views/admin/AdminOverviewView';

// Views
import { LoginView } from './presentation/views/auth/LoginView';
import { RegisterView, RegisterAccountType } from './presentation/views/auth/RegisterView';
import { RegisterClientView } from './presentation/views/auth/RegisterClientView';
import { RegisterTechnicianView } from './presentation/views/auth/RegisterTechnicianView';
import { RegisterBranchView } from './presentation/views/auth/RegisterBranchView';
import { VerifyCodeView } from './presentation/views/auth/VerifyCodeView';
import { ForgotPasswordView } from './presentation/views/auth/ForgotPasswordView';
import { BranchDashboardView } from './presentation/views/branch/BranchDashboardView';
import { LiveDispatchView } from './presentation/views/branch/LiveDispatchView';
import { InventoryManagementView } from './presentation/views/branch/InventoryManagementView';
import { BranchScheduleView } from './presentation/views/branch/BranchScheduleView';
import { BranchOrdersView } from './presentation/views/branch/BranchOrdersView';
import { BranchMarketplaceView } from './presentation/views/branch/BranchMarketplaceView';
import { AdminOverviewView } from './presentation/views/admin/AdminOverviewView';
import { TechnicianManagementView } from './presentation/views/admin/TechnicianManagementView';
import { BranchManagementView } from './presentation/views/admin/BranchManagementView';
import { CategoryManagementView } from './presentation/views/admin/CategoryManagementView';
import { IncidentsReportsView } from './presentation/views/admin/IncidentsReportsView';
import { TechnicianPortalView } from './presentation/views/technician/TechnicianPortalView';
import { TechnicianMarketplaceView } from './presentation/views/technician/TechnicianMarketplaceView';
import { TechnicianHomeView } from './presentation/views/technician/TechnicianHomeView';
import { TechnicianProfessionalProfileView } from './presentation/views/technician/TechnicianProfessionalProfileView';
import { ClientHomeView } from './presentation/views/client/ClientHomeView';
import { ClientBranchListView } from './presentation/views/client/ClientBranchListView';
import { ClientRequestServiceView } from './presentation/views/client/ClientRequestServiceView';
import { BranchTeamView } from './presentation/views/branch/BranchTeamView';
import { ClientStoreView } from './presentation/views/client/ClientStoreView';
import { ClientTrackingView } from './presentation/views/client/ClientTrackingView';
import { ClientOrdersView } from './presentation/views/client/ClientOrdersView';
import { ChatCenterView } from './presentation/views/chat/ChatCenterView';
import { ProfileView } from './presentation/views/profile/ProfileView';

// ─── Theme persistence ────────────────────────────────────────────────────────
function getInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem('jyp_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (_) {/* */}
  return 'dark';
}

function applyTheme(theme: 'dark' | 'light') {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('jyp_theme', theme); } catch (_) {/* */}
}

export function App() {
  // ── Theme ──────────────────────────────────────────────────────────────────
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  // ── Auth gate ──────────────────────────────────────────────────────────────
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState<string>('');
  const [authScreen, setAuthScreen] = useState<
    'login' | 'register' | 'register-client' | 'register-technician' | 'register-branch' | 'verify-code' | 'forgot-password'
  >('login');
  const [pendingEmail, setPendingEmail] = useState('');
  const [pendingDevCode, setPendingDevCode] = useState<string | undefined>(undefined);

  /** Navega a la vista inicial según el rol del usuario autenticado. */
  const enterApp = (user: UserEntity) => {
    if (user.branchId) setSelectedBranchId(user.branchId);
    setCurrentView(
      user.role === 'branch'
        ? 'branch-dashboard'
        : user.role === 'admin'
          ? 'admin-overview'
          : user.role === 'technician'
            ? 'tech-home'
            : 'client-home',
    );
    setIsAuthenticated(true);
  };

  // Restaurar sesión guardada al arrancar
  useEffect(() => {
    mockDb.restoreSession().then((ok) => {
      if (ok) enterApp(mockDb.currentUser!);
    });
  }, []);

  const handleLogin = async (email: string, password: string): Promise<boolean> => {
    setAuthError('');
    try {
      const user = await mockDb.login(email, password);
      if (!user.branchId && mockDb.branches.length > 0) {
        setSelectedBranchId(mockDb.branches[0].id);
      }
      enterApp(user);
      return true;
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'No se pudo iniciar sesión.');
      return false;
    }
  };

  const handleSelectRegisterType = (type: RegisterAccountType) => {
    setAuthScreen(
      type === 'client' ? 'register-client' : type === 'technician' ? 'register-technician' : 'register-branch',
    );
  };

  const handleRegistered = (email: string, devCode?: string) => {
    setPendingEmail(email);
    setPendingDevCode(devCode);
    setAuthScreen('verify-code');
  };

  const handleVerified = async (token: string, usuario: unknown) => {
    const user = await mockDb.bootstrapSession(token, usuario);
    enterApp(user);
  };

  const handleLogout = () => {
    mockDb.logout();
    setIsAuthenticated(false);
  };

  // ── Reactive mock-db subscription ─────────────────────────────────────────
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsubscribe = mockDb.subscribe(() => {
      setTick((t) => t + 1);
    });
    return unsubscribe;
  }, []);

  // Toast informativo global: se auto-oculta a los 6 segundos.
  useEffect(() => {
    if (!mockDb.lastInfoMessage) return;
    const timer = setTimeout(() => {
      mockDb.lastInfoMessage = null;
      setTick((t) => t + 1);
    }, 6000);
    return () => clearTimeout(timer);
  }, [mockDb.lastInfoMessage]);

  // ── Navigation & branch ────────────────────────────────────────────────────
  const [currentView, setCurrentView] = useState<string>('branch-dashboard');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');

  // ── Modals state ───────────────────────────────────────────────────────────
  const [selectedRequestToAssign, setSelectedRequestToAssign] = useState<ServiceRequest | null>(null);
  const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);

  // ── Per-branch cart state ──────────────────────────────────────────────────
  const [branchCarts, setBranchCarts] = useState<Record<string, CartItem[]>>(() => {
    try {
      const saved = localStorage.getItem('jyp_branch_carts_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('jyp_branch_carts_v1', JSON.stringify(branchCarts));
    } catch {/* */}
  }, [branchCarts]);

  const handleUpdateBranchCart = (branchId: string, items: CartItem[]) => {
    setBranchCarts((prev) => ({
      ...prev,
      [branchId]: items,
    }));
  };

  const currentUser = mockDb.currentUser as UserEntity;
  const currentRole = currentUser?.role ?? 'client';

  // RF-06: el rol, no sólo el menú, decide qué vistas pueden abrirse.
  const selectView = useCallback((view: string) => {
    if (isViewAllowedForRole(view, currentRole)) setCurrentView(view);
  }, [currentRole, setCurrentView]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (!isViewAllowedForRole(currentView, currentRole)) {
      setCurrentView(
        currentRole === 'admin' ? 'admin-overview'
          : currentRole === 'branch' ? 'branch-dashboard'
            : currentRole === 'technician' ? 'tech-home'
              : 'client-home',
      );
    }
  }, [currentRole, currentView, isAuthenticated]);

  const currentBranch =
    mockDb.branches.find((b) => b.id === selectedBranchId) || mockDb.branches[0];

  const branchRequests = mockDb.serviceRequests.filter((r) => r.branchId === selectedBranchId);
  const branchProducts = mockDb.products.filter((p) => p.branchId === selectedBranchId);
  const branchTechnicians = mockDb.users.filter((u) => u.role === 'technician');
  const branchAppointments = mockDb.appointments.filter((a) => a.branchId === selectedBranchId);
  const branchOrders = mockDb.orders.filter((o) => o.branchId === selectedBranchId);

  // Counters for sidebar badges
  const counts = {
    pendingRequests: branchRequests.filter((r) => r.status === 'pending').length,
    activeAppointments: branchAppointments.filter((a) => a.status === 'scheduled').length,
    lowStock: branchProducts.filter((p) => p.stock <= p.minStockAlert).length,
    pendingOrders: branchOrders.filter((o) => o.status === 'pending' || o.status === 'preparing').length,
    unreadMessages: mockDb.conversations.reduce((n, c) => n + (c.unreadCount || 0), 0),
  };

  // ── Mutations ──────────────────────────────────────────────────────────────
  const handleUpdateStatus = (requestId: string, status: ServiceStatus) => {
    void mockDb.updateServiceStatus(requestId, status, 'tecnico').catch(() => {
      // La fachada ya publicó el error en lastInfoMessage (toast global).
    });
  };

  const handleAssignTech = (requestId: string, technicianId: string) => {
    void mockDb.assignTechnician(requestId, technicianId).catch((e) => {
      console.error('No se pudo asignar el técnico:', e);
    });
  };

  const handleUpdateStock = (productId: string, newStock: number) => {
    void mockDb.updateProductStock(productId, newStock).catch((e) => {
      console.error('No se pudo actualizar el stock:', e);
    });
  };

  const handleCreateProduct = async (
    data: Omit<Product, 'id'>,
    imagen: File,
  ): Promise<boolean> => {
    try {
      await mockDb.createProduct(data, imagen);
      return true;
    } catch {
      return false;
    }
  };

  const handleDeleteProduct = (productId: string) => {
    void mockDb.deleteProduct(productId).catch(() => {
      // El error ya fue publicado en lastInfoMessage.
    });
  };

  const handleCreateRequest = (
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'status'> & { categoryId: number; ubicacionId?: number },
  ) => {
    void mockDb.createServiceRequest(data).catch((e) => {
      console.error('No se pudo crear la solicitud:', e);
    });
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    void mockDb.updateOrderStatus(orderId, status);
  };

  const handleRefreshOrder = useCallback(
    (orderId: string) => mockDb.refreshOrder(orderId),
    [],
  );

  /** Devuelve el resultado real del checkout del backend, o null si falla. */
  const handleCheckoutOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>,
  ): Promise<CheckoutResult | null> => {
    try {
      const order = await mockDb.checkout({
        branchId: orderData.branchId,
        items: orderData.items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
        deliveryType: orderData.deliveryType,
        deliveryAddress: orderData.deliveryAddress,
        paymentMethod:
          orderData.paymentMethod === 'plin' ? 'yape' : orderData.paymentMethod,
        culqiToken: orderData.culqiToken,
      });
      return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        qrData: order.qrData,
        status: order.status,
      };
    } catch (e) {
      console.error('Checkout error:', e);
      return null;
    }
  };

  const handleSendMessage = (conversationId: string, text: string) => {
    void mockDb.sendMessage(conversationId, currentUser.id, text);
  };

  const handleUpdateProfile = (updatedData: Partial<UserEntity>) => {
    void mockDb.updateUserProfile(updatedData).catch((e) => {
      console.error('No se pudo actualizar el perfil:', e);
    });
  };

  // ── AUTH SCREENS ───────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    if (authScreen === 'register') {
      return <RegisterView onSelectType={handleSelectRegisterType} onBackToLogin={() => setAuthScreen('login')} />;
    }
    if (authScreen === 'register-client') {
      return (
        <RegisterClientView
          onRegistered={handleRegistered}
          onBack={() => setAuthScreen('register')}
        />
      );
    }
    if (authScreen === 'register-technician') {
      return (
        <RegisterTechnicianView
          onRegistered={handleRegistered}
          onBack={() => setAuthScreen('register')}
        />
      );
    }
    if (authScreen === 'register-branch') {
      return (
        <RegisterBranchView
          onRegistered={handleRegistered}
          onBack={() => setAuthScreen('register')}
        />
      );
    }
    if (authScreen === 'verify-code') {
      return (
        <VerifyCodeView
          email={pendingEmail}
          devCode={pendingDevCode}
          onVerified={(token, usuario) => void handleVerified(token, usuario)}
          onBack={() => setAuthScreen('register')}
        />
      );
    }
    if (authScreen === 'forgot-password') {
      return <ForgotPasswordView onBackToLogin={() => setAuthScreen('login')} />;
    }
    return (
      <LoginView
        onLogin={handleLogin}
        onGoRegister={() => setAuthScreen('register')}
        onGoForgot={() => setAuthScreen('forgot-password')}
        error={authError}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  // ── MAIN APP SHELL ─────────────────────────────────────────────────────────
  return (
    <div className="app-layout">
      {/* Sidebar with Live Role Badges */}
      <Sidebar
        currentRole={currentRole}
        currentView={currentView}
        onSelectView={selectView}
        onLogout={handleLogout}
        counts={counts}
      />

      <div className="main-content">
        {/* Topbar with branch selector, search, theme toggle and user profile */}
        <Topbar
          branches={mockDb.branches}
          selectedBranchId={selectedBranchId}
          onSelectBranch={setSelectedBranchId}
          currentUser={currentUser}
          onResetDb={() => mockDb.resetToFactoryDefaults()}
          onSearch={(q) => console.log('Searching:', q)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenProfile={() => selectView('profile')}
        />

        {/* Dynamic View Content */}
        <main className="content-viewport">
          {/* PROFILE VIEW (all roles) */}
          {currentView === 'profile' && (
            <ProfileView
              currentUser={currentUser}
              onUpdateProfile={handleUpdateProfile}
              onLogout={handleLogout}
            />
          )}

          {/* BRANCH VIEWS */}
          {currentView === 'branch-dashboard' && (
            <BranchDashboardView
              branchName={currentBranch.name}
              requests={branchRequests}
              products={branchProducts}
              technicians={branchTechnicians}
              onOpenDispatch={() => selectView('live-dispatch')}
              onOpenInventory={() => selectView('inventory')}
              onSelectRequest={(req) => setSelectedRequestToAssign(req)}
            />
          )}

          {currentView === 'live-dispatch' && (
            <LiveDispatchView
              requests={branchRequests}
              technicians={branchTechnicians}
              onUpdateStatus={handleUpdateStatus}
              onAssignTech={(req) => setSelectedRequestToAssign(req)}
            />
          )}

          {currentView === 'branch-marketplace' && (
            <BranchMarketplaceView
              branchName={currentBranch.name}
              openRequests={mockDb.getOpenMarketplaceRequests()}
              technicians={branchTechnicians}
              onSendOffer={(requestId, price, message, technicianId, isCounter) => {
                mockDb.sendOffer(requestId, price, message, technicianId, isCounter);
              }}
            />
          )}

          {currentView === 'inventory' && (
            <InventoryManagementView
              products={branchProducts}
              onUpdateStock={handleUpdateStock}
              onDeleteProduct={handleDeleteProduct}
              onOpenNewProductModal={() => setIsNewProductModalOpen(true)}
            />
          )}

          {currentView === 'branch-schedule' && (
            <BranchScheduleView appointments={branchAppointments} />
          )}

          {currentView === 'branch-team' && (
            <BranchTeamView
              technicians={mockDb.users.filter((u) => u.isBranchEmployee)}
              onCreate={(data) => mockDb.createInternalTechnician(data)}
              onUpdate={(usuarioId, data) => mockDb.updateInternalTechnician(usuarioId, data)}
              onDelete={(usuarioId) => mockDb.deleteInternalTechnician(usuarioId)}
            />
          )}

          {currentView === 'branch-orders' && (
            <BranchOrdersView
              orders={branchOrders}
              onUpdateOrderStatus={handleUpdateOrderStatus}
            />
          )}

          {/* ADMIN CENTRAL VIEWS */}
          {currentView === 'admin-overview' && (
            <AdminOverviewView
              branches={mockDb.branches}
              requests={mockDb.serviceRequests}
              metrics={(mockDb.techStats as unknown as { __metrics?: AdminMetricsSnapshot }).__metrics}
              cancellations={mockDb.adminCancellations as AdminCancellationItem[]}
            />
          )}

          {currentView === 'admin-technicians' && (
            <TechnicianManagementView
              technicians={branchTechnicians}
              wallets={mockDb.wallets}
            />
          )}

          {currentView === 'admin-branches' && (
            <BranchManagementView
              branches={mockDb.branches}
            />
          )}

          {currentView === 'admin-categories' && (
            <CategoryManagementView />
          )}

          {currentView === 'admin-incidents' && (
            <IncidentsReportsView />
          )}

          {/* TECHNICIAN VIEWS */}
          {currentView === 'tech-home' && (
            <TechnicianHomeView
              currentUser={currentUser}
              activeJobs={mockDb.serviceRequests.filter(
                (r) => r.technicianId === currentUser.id && r.status !== 'completed' && r.status !== 'cancelled'
              )}
              completedJobs={mockDb.serviceRequests.filter(
                (r) => r.technicianId === currentUser.id && r.status === 'completed'
              )}
              incomingRequests={mockDb.getOpenMarketplaceRequests()}
              wallet={mockDb.wallets[currentUser.id] || Object.values(mockDb.wallets)[0]}
              profile={mockDb.technicianProfile}
              isOnline={(mockDb.techStats[currentUser.id]?.activeStatus ?? 'online') === 'online'}
              onToggleAvailability={(val) => mockDb.toggleTechAvailability(currentUser.id, val)}
              onNavigateToMarketplace={() => selectView('tech-marketplace')}
              onNavigateToProfessionalProfile={() => selectView('tech-profile')}
              onOpenChat={() => selectView('chat-center')}
              onUpdateJobStatus={handleUpdateStatus}
              onSendOffer={(requestId, price, message, isCounter) =>
                mockDb.sendOffer(requestId, price, message, currentUser.id, isCounter)
              }
            />
          )}

          {currentView === 'tech-profile' && (
            <TechnicianProfessionalProfileView
              profile={mockDb.technicianProfile}
              wallet={mockDb.wallets[currentUser.id] || Object.values(mockDb.wallets)[0]}
              onBack={() => selectView('tech-home')}
            />
          )}

          {currentView === 'tech-portal' && (
            <TechnicianPortalView
              isBranchEmployee={currentUser.isBranchEmployee}
              activeJobs={mockDb.serviceRequests.filter(
                (r) => r.technicianId === currentUser.id && r.status !== 'completed' && r.status !== 'cancelled'
              )}
              wallet={mockDb.wallets[currentUser.id] || Object.values(mockDb.wallets)[0]}
              isOnline={(mockDb.techStats[currentUser.id]?.activeStatus ?? 'online') === 'online'}
              onUpdateStatus={handleUpdateStatus}
              onOpenChat={() => selectView('chat-center')}
              onToggleAvailability={(val) => mockDb.toggleTechAvailability(currentUser.id, val)}
            />
          )}

          {currentView === 'tech-marketplace' && (
            <TechnicianMarketplaceView
              isBranchEmployee={currentUser.isBranchEmployee}
              incomingRequests={mockDb.getOpenMarketplaceRequests()}
              isOnline={(mockDb.techStats[currentUser.id]?.activeStatus ?? 'online') === 'online'}
              onSendOffer={async (requestId, price, message, isCounter) => {
                try {
                  await mockDb.sendOffer(requestId, price, message, currentUser.id, isCounter);
                  return true;
                } catch {
                  return false;
                }
              }}
              hasOffered={(requestId) => mockDb.myOfferedRequestIds.has(String(requestId))}
              onToggleAvailability={(val) => mockDb.toggleTechAvailability(currentUser.id, val)}
            />
          )}

          {/* CLIENT VIEWS */}
          {currentView === 'client-home' && (
            <ClientHomeView
              currentUser={currentUser}
              activeRequests={mockDb.serviceRequests}
              branches={mockDb.branches}
              recentOrders={mockDb.orders}
              onNavigate={(view) => selectView(view)}
              onSelectBranch={(branchId) => {
                setSelectedBranchId(branchId);
                selectView('client-store');
              }}
            />
          )}

          {currentView === 'client-branches' && (
            <ClientBranchListView
              branches={mockDb.branches}
              products={mockDb.products}
              branchCarts={branchCarts}
              selectedBranchId={selectedBranchId}
              onSelectBranch={(branchId) => {
                setSelectedBranchId(branchId);
                selectView('client-store');
              }}
              onGoHome={() => selectView('client-home')}
            />
          )}

          {currentView === 'client-request' && (
            <ClientRequestServiceView
              branchId={selectedBranchId}
              branchName={currentBranch.name}
              currentUser={currentUser}
              categories={mockDb.serviceCategories}
              onSubmitRequest={handleCreateRequest}
              getEstimate={(categoryId, priority, latitude, longitude) =>
                mockDb.fetchEstimate({ categoryId, priority, latitude, longitude })
              }
              savedLocations={mockDb.savedLocList}
              getSavedLocations={() => mockDb.fetchSavedLocations()}
              onSaveLocation={(data) => mockDb.saveLocation(data)}
            />
          )}

          {currentView === 'client-store' && (
            <ClientStoreView
              products={branchProducts}
              branch={currentBranch}
              currentUser={currentUser}
              cart={branchCarts[selectedBranchId] || []}
              onUpdateCart={(items) => handleUpdateBranchCart(selectedBranchId, items)}
              onCheckoutOrder={(orderData) => handleCheckoutOrder(orderData)}
              onRefreshOrder={handleRefreshOrder}
              onBackToBranches={() => selectView('client-branches')}
              allBranchCarts={branchCarts}
              branches={mockDb.branches}
              onSelectOtherBranch={(branchId) => {
                setSelectedBranchId(branchId);
              }}
              onGoToOrders={() => selectView('client-orders')}
            />
          )}

          {currentView === 'client-tracking' && (
            <ClientTrackingView
              requests={mockDb.serviceRequests}
              currentUserId={currentUser.id}
              onOpenChat={() => selectView('chat-center')}
              onAcceptOffer={(serviceId, offer) => mockDb.acceptOffer(serviceId, offer)}
              onCancelRequest={(serviceId) => void mockDb.cancelService(serviceId, 'Cancelado por el cliente desde la web')}
              onRateService={(serviceId, stars, comment, tagIds) => mockDb.rateService(serviceId, stars, comment, tagIds)}
              getRatingTags={() => mockDb.fetchRatingTags()}
            />
          )}

          {currentView === 'client-orders' && (
            <ClientOrdersView
              orders={mockDb.orders}
              currentUserId={currentUser.id}
            />
          )}

          {/* CHAT CENTER */}
          {currentView === 'chat-center' && (
            <ChatCenterView
              conversations={mockDb.conversations}
              messages={mockDb.messages}
              currentUser={currentUser}
              onSendMessage={handleSendMessage}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {selectedRequestToAssign && (
        <AssignTechModal
          request={selectedRequestToAssign}
          technicians={branchTechnicians}
          onClose={() => setSelectedRequestToAssign(null)}
          onAssign={handleAssignTech}
        />
      )}

      {isNewProductModalOpen && (
        <NewProductModal
          branchId={selectedBranchId}
          onClose={() => setIsNewProductModalOpen(false)}
          onCreateProduct={handleCreateProduct}
        />
      )}

      {/* Toast informativo global (eventos Socket.IO como oferta no seleccionada) */}
      {mockDb.lastInfoMessage && (
        <div
          className="cyber-card"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 10000,
            maxWidth: '380px',
            padding: '14px 16px',
            border: '1px solid var(--primary)',
            background: 'var(--bg-card)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', lineHeight: 1.5 }}>
            {mockDb.lastInfoMessage}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
