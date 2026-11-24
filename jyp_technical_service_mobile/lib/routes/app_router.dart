import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../application/providers.dart';
import '../screens/auth/splash_screen.dart';
import '../screens/auth/account_type_screen.dart';
import '../screens/auth/login_screen.dart';
import '../screens/auth/register_client_screen.dart';
import '../screens/auth/register_technician_screen.dart';
import '../screens/auth/register_branch_screen.dart';
import '../screens/auth/verify_code_screen.dart';
import '../screens/auth/forgot_password_screen.dart';
import '../screens/auth/reset_password_screen.dart';
import '../screens/client/client_home_screen.dart';
import '../screens/client/branch_list_screen.dart';
import '../screens/client/branch_catalog_screen.dart';
import '../screens/client/cart_screen.dart';
import '../screens/client/checkout_screen.dart';
import '../screens/client/culqi_card_screen.dart';
import '../screens/client/order_confirmed_screen.dart';
import '../screens/client/order_detail_screen.dart';
import '../screens/client/order_history_screen.dart';
import '../screens/client/service_request_screen.dart';
import '../screens/client/service_summary_screen.dart';
import '../screens/client/searching_technician_screen.dart';
import '../screens/client/appointment_detail_screen.dart';
import '../screens/client/appointment_cancel_screen.dart';
import '../screens/client/appointment_cancelled_screen.dart';
import '../screens/client/schedule_appointment_screen.dart';
import '../screens/client/chat_screen.dart';
import '../screens/client/profile_screen.dart';
import '../screens/client/edit_profile_screen.dart';
import '../screens/client/delivery_addresses_screen.dart';
import '../screens/client/help_center_screen.dart';
import '../screens/client/quick_service_screen.dart';
import '../screens/technician/technician_home_screen.dart';
import '../screens/technician/client_requests_screen.dart';
import '../screens/technician/tech_appointment_detail_screen.dart';
import '../screens/technician/tech_chat_screen.dart';
import '../screens/technician/tech_cancel_appointment_screen.dart';
import '../screens/branch/branch_home_screen.dart';
import '../screens/branch/branch_catalog_mgmt_screen.dart';
import '../screens/branch/branch_orders_screen.dart';
import '../screens/branch/branch_schedule_screen.dart';
import '../screens/branch/branch_chats_screen.dart';
import '../screens/branch/branch_profile_screen.dart';
import '../screens/branch/add_product_screen.dart';
import '../screens/shared/services_available_screen.dart';
import '../screens/shared/it_marketplace_screen.dart';
import '../screens/technician/tech_profile_screen.dart';
import '../screens/technician/tech_wallet_screen.dart';
import '../screens/client/client_rating_screen.dart';
import '../screens/client/notifications_screen.dart';

class AppRouter {
  static final GoRouter router = GoRouter(
    initialLocation: '/splash',
    debugLogDiagnostics: true,
    routes: [
      // ─── Auth ──────────────────────────────────────────────
      GoRoute(
        path: '/splash',
        name: 'splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/account-type',
        name: 'accountType',
        builder: (context, state) => const AccountTypeScreen(),
      ),
      GoRoute(
        path: '/login',
        name: 'login',
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: '/register/client',
        name: 'registerClient',
        builder: (context, state) => const RegisterClientScreen(),
      ),
      GoRoute(
        path: '/register/technician',
        name: 'registerTechnician',
        builder: (context, state) => const RegisterTechnicianScreen(),
      ),
      GoRoute(
        path: '/register/branch',
        name: 'registerBranch',
        builder: (context, state) => const RegisterBranchScreen(),
      ),
      GoRoute(
        path: '/verify-code',
        name: 'verifyCode',
        builder: (context, state) => VerifyCodeScreen(
          email: state.uri.queryParameters['email'] ?? '',
        ),
      ),
      GoRoute(
        path: '/forgot-password',
        name: 'forgotPassword',
        builder: (context, state) => const ForgotPasswordScreen(),
      ),
      GoRoute(
        path: '/reset-password',
        name: 'resetPassword',
        builder: (context, state) => ResetPasswordScreen(
          email: state.uri.queryParameters['email'] ?? '',
        ),
      ),

      // ─── Client ────────────────────────────────────────────
      GoRoute(
        path: '/client',
        name: 'clientHome',
        builder: (context, state) => const ClientHomeScreen(),
      ),
      GoRoute(
        path: '/client/home',
        builder: (context, state) => const ClientHomeScreen(),
      ),
      GoRoute(
        path: '/client/branches',
        name: 'branchList',
        builder: (context, state) => const BranchListScreen(),
      ),
      GoRoute(
        path: '/client/branches/:id/catalog',
        name: 'branchCatalog',
        builder: (context, state) => BranchCatalogScreen(
          branchId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/client/cart',
        name: 'cart',
        builder: (context, state) => const CartScreen(),
      ),
      GoRoute(
        path: '/client/checkout',
        name: 'checkout',
        builder: (context, state) => const CheckoutScreen(),
      ),
      GoRoute(
        path: '/client/payment/card',
        name: 'culqiCard',
        builder: (context, state) {
          final args = state.extra is Map
              ? (state.extra as Map).cast<String, dynamic>()
              : <String, dynamic>{};
          return CulqiCardScreen(
            amount: double.tryParse(args['amount']?.toString() ?? '') ?? 0,
            email: args['email']?.toString() ?? '',
            publicKey: args['publicKey']?.toString(),
            isTestMode: args['isTestMode'] == true,
          );
        },
      ),
      GoRoute(
        path: '/client/order-confirmed',
        name: 'orderConfirmed',
        builder: (context, state) => OrderConfirmedScreen(
          order: state.extra is Order ? state.extra as Order : null,
        ),
      ),
      GoRoute(
        path: '/client/orders',
        name: 'orderHistory',
        builder: (context, state) => const OrderHistoryScreen(),
      ),
      GoRoute(
        path: '/client/orders/:id',
        name: 'orderDetail',
        builder: (context, state) => OrderDetailScreen(
          orderId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/client/service-request',
        name: 'serviceRequest',
        builder: (context, state) => const ServiceRequestScreen(),
      ),
      GoRoute(
        path: '/client/service-summary',
        name: 'serviceSummary',
        builder: (context, state) => const ServiceSummaryScreen(),
      ),
      GoRoute(
        path: '/client/searching-technician/:id',
        name: 'searchingTechnician',
        builder: (context, state) => SearchingTechnicianScreen(
          serviceId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/client/searching-technician',
        builder: (context, state) => const SearchingTechnicianScreen(
          serviceId: '',
        ),
      ),
      GoRoute(
        path: '/client/searching/:id',
        builder: (context, state) => SearchingTechnicianScreen(
          serviceId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/client/appointment/:id',
        name: 'appointmentDetail',
        builder: (context, state) => AppointmentDetailScreen(
          appointmentId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/client/appointment/:id/cancel',
        name: 'appointmentCancel',
        builder: (context, state) => AppointmentCancelScreen(
          appointmentId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/client/appointment-cancelled',
        name: 'appointmentCancelled',
        builder: (context, state) => const AppointmentCancelledScreen(),
      ),
      GoRoute(
        path: '/client/schedule',
        name: 'scheduleAppointment',
        builder: (context, state) => const ScheduleAppointmentScreen(),
      ),
      GoRoute(
        path: '/client/chat/:id',
        name: 'chat',
        builder: (context, state) => ChatScreen(
          chatId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/client/quick-service',
        name: 'quickService',
        builder: (context, state) => const QuickServiceScreen(),
      ),
      GoRoute(
        path: '/client/profile',
        name: 'clientProfile',
        builder: (context, state) => const ProfileScreen(),
      ),
      GoRoute(
        path: '/client/profile/edit',
        name: 'editProfile',
        builder: (context, state) => const EditProfileScreen(),
      ),
      GoRoute(
        path: '/client/addresses',
        name: 'deliveryAddresses',
        builder: (context, state) => const DeliveryAddressesScreen(),
      ),
      GoRoute(
        path: '/client/help',
        name: 'helpCenter',
        builder: (context, state) => const HelpCenterScreen(),
      ),
      GoRoute(
        path: '/client/notifications',
        name: 'notifications',
        builder: (context, state) => const NotificationsScreen(),
      ),
      GoRoute(
        path: '/client/rating/:id',
        name: 'clientRating',
        builder: (context, state) => ClientRatingScreen(
          appointmentId: state.pathParameters['id']!,
          technicianName: state.uri.queryParameters['techName'] ?? 'Técnico',
        ),
      ),

      // ─── Technician ─────────────────────────────────────────
      GoRoute(
        path: '/technician',
        name: 'technicianHome',
        builder: (context, state) => const TechnicianHomeScreen(),
      ),
      GoRoute(
        path: '/technician/profile',
        name: 'techProfile',
        builder: (context, state) => const TechProfileScreen(),
      ),
      GoRoute(
        path: '/technician/wallet',
        name: 'techWallet',
        builder: (context, state) => const TechWalletScreen(),
      ),
      GoRoute(
        path: '/technician/requests',
        name: 'clientRequests',
        builder: (context, state) => const ClientRequestsScreen(),
      ),
      GoRoute(
        path: '/technician/appointment/:id',
        name: 'techAppointmentDetail',
        builder: (context, state) => TechAppointmentDetailScreen(
          appointmentId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/technician/appointment/:id/cancel',
        name: 'techCancelAppointment',
        builder: (context, state) => TechCancelAppointmentScreen(
          appointmentId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/technician/chat/:id',
        name: 'techChat',
        builder: (context, state) => TechChatScreen(
          chatId: state.pathParameters['id']!,
        ),
      ),

      // ─── Branch / Sucursal ───────────────────────────────────
      GoRoute(
        path: '/branch',
        name: 'branchHome',
        builder: (context, state) => const BranchHomeScreen(),
      ),
      GoRoute(
        path: '/branch/catalog',
        name: 'branchCatalogMgmt',
        builder: (context, state) => const BranchCatalogMgmtScreen(),
      ),
      GoRoute(
        path: '/branch/catalog/add',
        name: 'addProduct',
        builder: (context, state) => const AddProductScreen(),
      ),
      GoRoute(
        path: '/branch/orders',
        name: 'branchOrders',
        builder: (context, state) => const BranchOrdersScreen(),
      ),
      GoRoute(
        path: '/branch/schedule',
        name: 'branchSchedule',
        builder: (context, state) => const BranchScheduleScreen(),
      ),
      GoRoute(
        path: '/branch/chats',
        name: 'branchChats',
        builder: (context, state) => const BranchChatsScreen(),
      ),
      GoRoute(
        path: '/branch/profile',
        name: 'branchProfile',
        builder: (context, state) => const BranchProfileScreen(),
      ),

      // ─── Shared ─────────────────────────────────────────────
      GoRoute(
        path: '/services',
        name: 'servicesAvailable',
        builder: (context, state) => const ServicesAvailableScreen(),
      ),
      GoRoute(
        path: '/marketplace',
        name: 'itMarketplace',
        builder: (context, state) => const ItMarketplaceScreen(),
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      backgroundColor: const Color(0xFF080D08),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, color: Color(0xFF13EC13), size: 64),
            const SizedBox(height: 16),
            Text(
              'Pagina no encontrada',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: () => context.go('/splash'),
              child: const Text('Ir al inicio'),
            ),
          ],
        ),
      ),
    ),
  );
}

