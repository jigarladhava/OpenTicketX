import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;

class ApiClient {
  static const String baseUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3000/api');
  String? _accessToken;
  Future<String?> Function()? _refreshTokenCallback;
  bool _isRefreshing = false;

  String? get accessToken => _accessToken;

  void setToken(String token) {
    _accessToken = token;
  }

  void clearToken() {
    _accessToken = null;
  }

  void setRefreshCallback(Future<String?> Function()? callback) {
    _refreshTokenCallback = callback;
  }

  Map<String, String> get _headers => {
    'Content-Type': 'application/json',
    if (_accessToken != null) 'Authorization': 'Bearer $_accessToken',
  };

  Future<Map<String, dynamic>> get(String path, {Map<String, dynamic>? queryParameters}) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: queryParameters?.map((k, v) => MapEntry(k, v.toString())));
    return _send(() => http.get(uri, headers: _headers));
  }

  Future<Map<String, dynamic>> post(String path, {Map<String, dynamic>? body}) async {
    final uri = Uri.parse('$baseUrl$path');
    return _send(() => http.post(uri, headers: _headers, body: jsonEncode(body)));
  }

  Future<Map<String, dynamic>> put(String path, {Map<String, dynamic>? body}) async {
    final uri = Uri.parse('$baseUrl$path');
    return _send(() => http.put(uri, headers: _headers, body: jsonEncode(body)));
  }

  Future<Map<String, dynamic>> patch(String path, {Map<String, dynamic>? body}) async {
    final uri = Uri.parse('$baseUrl$path');
    return _send(() => http.patch(uri, headers: _headers, body: jsonEncode(body)));
  }

  Future<Map<String, dynamic>> multipartPost(String path, {required File file, required String fieldName, Map<String, String>? fields}) async {
    Future<http.Response> sendRequest() async {
      final uri = Uri.parse('$baseUrl$path');
      final request = http.MultipartRequest('POST', uri);
      request.headers.addAll(_headers);
      request.files.add(await http.MultipartFile.fromPath(fieldName, file.path));
      if (fields != null) request.fields.addAll(fields);
      final streamed = await request.send();
      return http.Response.fromStream(streamed);
    }
    return _send(sendRequest);
  }

  Future<Map<String, dynamic>> _send(Future<http.Response> Function() request) async {
    final response = await request();
    return _handleResponse(response, retry: request);
  }

  Future<Map<String, dynamic>> _handleResponse(http.Response response, {required Future<http.Response> Function() retry, bool hasRetried = false}) async {
    Map<String, dynamic>? body;
    try {
      final decoded = jsonDecode(response.body);
      body = decoded is Map<String, dynamic> ? decoded : null;
    } catch (_) {
      body = null;
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (body == null) {
        throw ApiException(response.statusCode, 'Request failed: HTTP ${response.statusCode}');
      }
      if (body['success'] == true && body.containsKey('data')) {
        return body['data'] as Map<String, dynamic>;
      }
      return body;
    }

    if (response.statusCode == 401 && !hasRetried && _refreshTokenCallback != null && !_isRefreshing) {
      _isRefreshing = true;
      final newToken = await _refreshTokenCallback!();
      _isRefreshing = false;
      if (newToken != null) {
        _accessToken = newToken;
        final retryResponse = await retry();
        return _handleResponse(retryResponse, retry: retry, hasRetried: true);
      }
    }

    final rawMessage = body?['message'];
    final message = rawMessage == null
      ? 'Request failed: HTTP ${response.statusCode}'
      : (rawMessage is List ? rawMessage.join(', ') : rawMessage.toString());
    throw ApiException(response.statusCode, message);
  }
}

class ApiException implements Exception {
  final int statusCode;
  final String message;
  ApiException(this.statusCode, this.message);
  @override
  String toString() => message;
}
