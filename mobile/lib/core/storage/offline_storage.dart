import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

class OfflineStorageService {
  static const String _ticketsKey = 'cached_tickets';
  static const String _sitesKey = 'cached_sites';
  static const String _pendingUploadsKey = 'pending_uploads';
  static const String _lastSyncKey = 'last_sync';

  final SharedPreferences _prefs;

  OfflineStorageService(this._prefs);

  Future<void> cacheTickets(List<Map<String, dynamic>> tickets) async {
    await _prefs.setString(_ticketsKey, jsonEncode(tickets));
    await _prefs.setString(_lastSyncKey, DateTime.now().toIso8601String());
  }

  List<Map<String, dynamic>> getCachedTickets() {
    final raw = _prefs.getString(_ticketsKey);
    if (raw == null) return [];
    try {
      final List<dynamic> decoded = jsonDecode(raw);
      return decoded.cast<Map<String, dynamic>>();
    } catch (_) {
      return [];
    }
  }

  Future<void> cacheSites(List<Map<String, dynamic>> sites) async {
    await _prefs.setString(_sitesKey, jsonEncode(sites));
  }

  List<Map<String, dynamic>> getCachedSites() {
    final raw = _prefs.getString(_sitesKey);
    if (raw == null) return [];
    try {
      final List<dynamic> decoded = jsonDecode(raw);
      return decoded.cast<Map<String, dynamic>>();
    } catch (_) {
      return [];
    }
  }

  Future<void> addPendingUpload(Map<String, dynamic> upload) async {
    final pending = getPendingUploads();
    pending.add({...upload, 'queuedAt': DateTime.now().toIso8601String()});
    await _prefs.setString(_pendingUploadsKey, jsonEncode(pending));
  }

  List<Map<String, dynamic>> getPendingUploads() {
    final raw = _prefs.getString(_pendingUploadsKey);
    if (raw == null) return [];
    try {
      final List<dynamic> decoded = jsonDecode(raw);
      return decoded.cast<Map<String, dynamic>>();
    } catch (_) {
      return [];
    }
  }

  Future<void> removePendingUpload(int index) async {
    final pending = getPendingUploads();
    if (index >= 0 && index < pending.length) {
      pending.removeAt(index);
      await _prefs.setString(_pendingUploadsKey, jsonEncode(pending));
    }
  }

  Future<void> clearPendingUploads() async {
    await _prefs.remove(_pendingUploadsKey);
  }

  DateTime? get lastSync {
    final raw = _prefs.getString(_lastSyncKey);
    if (raw == null) return null;
    try {
      return DateTime.parse(raw);
    } catch (_) {
      return null;
    }
  }

  bool get isStale {
    final sync = lastSync;
    if (sync == null) return true;
    return DateTime.now().difference(sync).inMinutes > 30;
  }

  Future<void> clearAll() async {
    await _prefs.remove(_ticketsKey);
    await _prefs.remove(_sitesKey);
    await _prefs.remove(_pendingUploadsKey);
    await _prefs.remove(_lastSyncKey);
  }
}
