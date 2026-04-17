import 'package:geolocator/geolocator.dart';

class GpsService {
  Future<bool> requestPermission() async {
    bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) return false;

    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.deniedForever) return false;
    if (permission == LocationPermission.denied) return false;

    return true;
  }

  Future<Position?> getCurrentPosition() async {
    try {
      final hasPermission = await requestPermission();
      if (!hasPermission) return null;

      return await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
        timeLimit: const Duration(seconds: 15),
      );
    } catch (_) {
      return null;
    }
  }

  Stream<Position> getPositionStream() {
    const LocationSettings settings = LocationSettings(
      accuracy: LocationAccuracy.high,
      distanceFilter: 5,
    );
    return Geolocator.getPositionStream(locationSettings: settings);
  }

  double calculateDistance(
    double startLat,
    double startLng,
    double endLat,
    double endLng,
  ) {
    return Geolocator.distanceBetween(startLat, startLng, endLat, endLng);
  }

  bool isWithinGeofence(
    double currentLat,
    double currentLng,
    double siteLat,
    double siteLng,
    double radiusMeters,
  ) {
    final distance = calculateDistance(currentLat, currentLng, siteLat, siteLng);
    return distance <= radiusMeters;
  }

  Future<GeoFenceResult> validateGeoFence(
    double currentLat,
    double currentLng,
    double siteLat,
    double siteLng,
    double radiusMeters,
  ) async {
    final distance = calculateDistance(currentLat, currentLng, siteLat, siteLng);
    return GeoFenceResult(
      distance: distance,
      isWithinFence: distance <= radiusMeters,
      radiusMeters: radiusMeters,
    );
  }
}

class GeoFenceResult {
  final double distance;
  final bool isWithinFence;
  final double radiusMeters;

  GeoFenceResult({
    required this.distance,
    required this.isWithinFence,
    required this.radiusMeters,
  });

  String get distanceText {
    if (distance < 1000) return '${distance.round()}m';
    return '${(distance / 1000).toStringAsFixed(1)}km';
  }

  String get statusText {
    if (isWithinFence) return 'Within geofence ($distanceText)';
    return 'Outside geofence ($distanceText, radius: ${radiusMeters.round()}m)';
  }
}
