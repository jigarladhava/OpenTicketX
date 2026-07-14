import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../network/api_client.dart';

class AuthService extends ChangeNotifier {
  final ApiClient _apiClient;
  bool _isAuthenticated = false;
  Map<String, dynamic>? _user;
  String? _refreshToken;

  bool get isAuthenticated => _isAuthenticated;
  Map<String, dynamic>? get user => _user;
  String? get refreshToken => _refreshToken;

  AuthService(this._apiClient);

  Future<bool> tryAutoLogin() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('accessToken');
    if (token == null) return false;

    _apiClient.setToken(token);
    _refreshToken = prefs.getString('refreshToken');
    final userStr = prefs.getString('user');
    if (userStr != null) {
      _user = Map<String, dynamic>.from(jsonDecode(userStr));
    }
    _isAuthenticated = true;
    notifyListeners();
    return true;
  }

  Future<void> login(String email, String password) async {
    final response = await _apiClient.post('/auth/login', body: {
      'email': email,
      'password': password,
    });

    final accessToken = response['accessToken'] as String;
    final refreshToken = response['refreshToken'] as String;
    _refreshToken = refreshToken;

    _apiClient.setToken(accessToken);
    _user = response['user'] as Map<String, dynamic>?;
    _isAuthenticated = true;

    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('accessToken', accessToken);
    await prefs.setString('refreshToken', refreshToken);
    if (_user != null) {
      await prefs.setString('user', jsonEncode(_user));
    }

    notifyListeners();
  }

  Future<bool> refreshAccessToken() async {
    if (_refreshToken == null) return false;
    try {
      final response = await _apiClient.post('/auth/refresh', body: {'refreshToken': _refreshToken});
      final accessToken = response['accessToken'] as String?;
      final newRefreshToken = response['refreshToken'] as String?;
      if (accessToken == null) return false;

      _apiClient.setToken(accessToken);
      if (newRefreshToken != null) {
        _refreshToken = newRefreshToken;
      }

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('accessToken', accessToken);
      if (newRefreshToken != null) {
        await prefs.setString('refreshToken', newRefreshToken);
      }
      notifyListeners();
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> logout() async {
    if (_refreshToken != null) {
      try {
        await _apiClient.post('/auth/logout', body: {'refreshToken': _refreshToken});
      } catch (_) {}
    }

    _apiClient.clearToken();
    _refreshToken = null;
    _user = null;
    _isAuthenticated = false;

    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('accessToken');
    await prefs.remove('refreshToken');
    await prefs.remove('user');

    notifyListeners();
  }

  String? get userName {
    if (_user == null) return null;
    return '${_user!['firstName'] ?? ''} ${_user!['lastName'] ?? ''}'.trim();
  }

  String? get userEmail => _user?['email'] as String?;
  List<String> get roles {
    final rolesList = _user?['roles'] as List<dynamic>?;
    return rolesList?.map((r) => r is String ? r : r['role'] as String).toList() ?? [];
  }
}
