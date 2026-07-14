import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:maintenance_ticketing/core/auth/auth_service.dart';
import 'package:maintenance_ticketing/core/network/api_client.dart';
import 'package:maintenance_ticketing/features/auth/login_screen.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'mocks/mock_api_client.dart';

void main() {
  setUpAll(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('LoginScreen', () {
    testWidgets('renders email and password fields', (WidgetTester tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Provider<ApiClient>(
            create: (_) => MockApiClient(),
            child: ChangeNotifierProvider<AuthService>(
              create: (context) => AuthService(context.read<ApiClient>()),
              child: const LoginScreen(),
            ),
          ),
        ),
      );

      expect(find.byType(TextFormField), findsNWidgets(2));
      expect(find.text('Maintenance Tickets'), findsOneWidget);
      expect(find.text('Sign in to your account'), findsOneWidget);
    });

    testWidgets('shows validation errors when fields are empty', (WidgetTester tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Provider<ApiClient>(
            create: (_) => MockApiClient(),
            child: ChangeNotifierProvider<AuthService>(
              create: (context) => AuthService(context.read<ApiClient>()),
              child: const LoginScreen(),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Sign In'));
      await tester.pumpAndSettle();

      expect(find.text('Enter email'), findsOneWidget);
      expect(find.text('Enter password'), findsOneWidget);
    });

    testWidgets('toggles password visibility', (WidgetTester tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Provider<ApiClient>(
            create: (_) => MockApiClient(),
            child: ChangeNotifierProvider<AuthService>(
              create: (context) => AuthService(context.read<ApiClient>()),
              child: const LoginScreen(),
            ),
          ),
        ),
      );

      expect(find.byIcon(Icons.visibility_off), findsOneWidget);
      await tester.tap(find.byIcon(Icons.visibility_off));
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.visibility), findsOneWidget);
    });
  });
}
