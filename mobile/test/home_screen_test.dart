import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:maintenance_ticketing/core/auth/auth_service.dart';
import 'package:maintenance_ticketing/core/network/api_client.dart';
import 'package:maintenance_ticketing/features/dashboard/home_screen.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'mocks/mock_api_client.dart';

void main() {
  setUpAll(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('HomeScreen', () {
    testWidgets('renders bottom navigation and dashboard', (WidgetTester tester) async {
      final apiClient = MockApiClient();
      final authService = AuthService(apiClient);
      await authService.login('test@test.com', 'password');

      await tester.pumpWidget(
        MaterialApp(
          home: MultiProvider(
            providers: [
              Provider<ApiClient>(create: (_) => apiClient),
              ChangeNotifierProvider<AuthService>(create: (_) => authService),
            ],
            child: const HomeScreen(),
          ),
        ),
      );

      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));

      expect(find.text('Maintenance Tickets'), findsOneWidget);
      expect(find.byType(NavigationBar), findsOneWidget);
      expect(find.byIcon(Icons.dashboard), findsOneWidget);
      expect(find.byIcon(Icons.confirmation_number_outlined), findsOneWidget);
      expect(find.byIcon(Icons.person_outline), findsOneWidget);
    });

    testWidgets('switches to tickets tab', (WidgetTester tester) async {
      final apiClient = MockApiClient();
      final authService = AuthService(apiClient);
      await authService.login('test@test.com', 'password');

      await tester.pumpWidget(
        MaterialApp(
          home: MultiProvider(
            providers: [
              Provider<ApiClient>(create: (_) => apiClient),
              ChangeNotifierProvider<AuthService>(create: (_) => authService),
            ],
            child: const HomeScreen(),
          ),
        ),
      );

      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));

      await tester.tap(find.byIcon(Icons.confirmation_number_outlined));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));

      expect(find.byType(FilterChip), findsWidgets);
    });
  });
}
