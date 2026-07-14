import 'package:maintenance_ticketing/core/network/api_client.dart';

class MockApiClient implements ApiClient {
  @override
  String? get accessToken => 'mock-token';

  @override
  void setToken(String token) {}

  @override
  void clearToken() {}

  @override
  void setRefreshCallback(Future<String?> Function()? callback) {}

  @override
  Future<Map<String, dynamic>> get(String path, {Map<String, dynamic>? queryParameters}) async {
    if (path == '/tickets/dashboard') {
      return {
        'kpis': {'activeTickets': 5},
        'sla': {'warning': 1, 'breached': 0},
        'tickets': {'resolvedToday': 2},
        'recentTickets': [],
      };
    }
    if (path == '/tickets') {
      return {
        'data': [
          {
            'id': 't1',
            'ticketNumber': 'TKT-001',
            'subject': 'Test Ticket',
            'status': 'NEW',
            'priority': 'HIGH',
            'slaStatus': 'ON_TRACK',
          }
        ],
        'meta': {'total': 1},
      };
    }
    return {};
  }

  @override
  Future<Map<String, dynamic>> post(String path, {Map<String, dynamic>? body}) async {
    if (path == '/auth/login') {
      return {
        'accessToken': 'mock-token',
        'refreshToken': 'mock-refresh',
        'user': {
          'id': 'u1',
          'email': body?['email'] ?? 'test@test.com',
          'firstName': 'Test',
          'lastName': 'User',
          'roles': ['MANAGER'],
        },
      };
    }
    return {};
  }

  @override
  Future<Map<String, dynamic>> put(String path, {Map<String, dynamic>? body}) async => {};

  @override
  Future<Map<String, dynamic>> patch(String path, {Map<String, dynamic>? body}) async => {};

  @override
  Future<Map<String, dynamic>> multipartPost(String path, {required dynamic file, required String fieldName, Map<String, String>? fields}) async => {};
}
