import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:maintenance_ticketing/core/network/api_client.dart';
import 'package:maintenance_ticketing/features/tickets/ticket_list_screen.dart';
import 'package:provider/provider.dart';

import 'mocks/mock_api_client.dart';

void main() {
  group('TicketListScreen', () {
    testWidgets('renders filter chips and ticket list', (WidgetTester tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Provider<ApiClient>(
              create: (_) => MockApiClient(),
              child: const TicketListScreen(),
            ),
          ),
        ),
      );

      await tester.pumpAndSettle();

      expect(find.byType(FilterChip), findsWidgets);
      expect(find.text('TKT-001'), findsOneWidget);
      expect(find.text('Test Ticket'), findsOneWidget);
    });

    testWidgets('shows ticket priority badge', (WidgetTester tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Provider<ApiClient>(
              create: (_) => MockApiClient(),
              child: const TicketListScreen(),
            ),
          ),
        ),
      );

      await tester.pumpAndSettle();

      expect(find.text('HIGH'), findsOneWidget);
    });
  });
}
