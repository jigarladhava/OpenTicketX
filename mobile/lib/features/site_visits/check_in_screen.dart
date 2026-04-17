import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:geolocator/geolocator.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';

class CheckInScreen extends StatefulWidget {
  final String ticketId;
  final Map<String, dynamic> ticket;

  const CheckInScreen({super.key, required this.ticketId, required this.ticket});

  @override
  State<CheckInScreen> createState() => _CheckInScreenState();
}

class _CheckInScreenState extends State<CheckInScreen> {
  final _workController = TextEditingController();
  final _partsController = TextEditingController();
  final _nextActionController = TextEditingController();
  final _remarksController = TextEditingController();
  final _overrideReasonController = TextEditingController();

  bool _loading = false;
  bool _checkedIn = false;
  String? _visitId;
  Position? _currentPosition;
  String _geoStatus = 'Checking...';
  bool _withinFence = false;

  @override
  void initState() {
    super.initState();
    _getCurrentLocation();
  }

  Future<void> _getCurrentLocation() async {
    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        setState(() => _geoStatus = 'Location service disabled');
        return;
      }

      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.deniedForever || permission == LocationPermission.denied) {
        setState(() => _geoStatus = 'Location permission denied');
        return;
      }

      final position = await Geolocator.getCurrentPosition(desiredAccuracy: LocationAccuracy.high);
      final site = widget.ticket['siteLocation'] as Map<String, dynamic>?;

      setState(() {
        _currentPosition = position;
        if (site != null) {
          final distance = Geolocator.distanceBetween(
            position.latitude, position.longitude,
            (site['latitude'] as num).toDouble(), (site['longitude'] as num).toDouble(),
          );
          final radius = (site['geoFenceRadius'] as num?)?.toDouble() ?? 100;
          _withinFence = distance <= radius;
          _geoStatus = 'Distance: ${distance.round()}m (${_withinFence ? 'Within fence' : 'Outside fence - ${radius}m radius'})';
        } else {
          _geoStatus = 'No site location configured';
        }
      });
    } catch (e) {
      setState(() => _geoStatus = 'Failed to get location: $e');
    }
  }

  Future<void> _checkIn() async {
    if (_currentPosition == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Location not available')));
      return;
    }

    if (!_withinFence && _overrideReasonController.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Outside geofence - provide override reason')));
      return;
    }

    setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      final response = await api.post('/site-visits', body: {
        'ticketId': widget.ticketId,
        'checkInLat': _currentPosition!.latitude,
        'checkInLng': _currentPosition!.longitude,
        'geoOverrideReason': !_withinFence ? _overrideReasonController.text : null,
      });

      setState(() {
        _visitId = response['id'];
        _checkedIn = true;
      });

      await api.patch('/tickets/${widget.ticketId}/status', body: {'status': 'SITE_VISIT_STARTED'});
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Checked in successfully')));
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString()), backgroundColor: AppTheme.dangerColor));
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _checkOut() async {
    if (_visitId == null) return;

    setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      await api.post('/site-visits/$_visitId/check-out', body: {
        'latitude': _currentPosition?.latitude,
        'longitude': _currentPosition?.longitude,
        'workPerformed': _workController.text,
        'partsUsed': _partsController.text,
        'nextAction': _nextActionController.text,
        'remarks': _remarksController.text,
      });
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Checked out successfully')));
      Navigator.pop(context, true);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString()), backgroundColor: AppTheme.dangerColor));
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final site = widget.ticket['siteLocation'] as Map<String, dynamic>?;

    return Scaffold(
      appBar: AppBar(title: Text('Site Visit - ${site?['siteName'] ?? 'Unknown Site'}')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    Icon(_withinFence ? Icons.check_circle : Icons.warning,
                      color: _withinFence ? AppTheme.successColor : AppTheme.warningColor),
                    const SizedBox(width: 12),
                    Expanded(child: Text(_geoStatus, style: const TextStyle(fontSize: 16))),
                  ]),
                  if (!_withinFence && !_checkedIn) ...[
                    const SizedBox(height: 12),
                    TextField(
                      controller: _overrideReasonController,
                      decoration: const InputDecoration(
                        labelText: 'Override Reason (required)',
                        border: OutlineInputBorder(),
                      ),
                      maxLines: 2,
                    ),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          if (!_checkedIn)
            SizedBox(
              width: double.infinity,
              height: 56,
              child: FilledButton.icon(
                onPressed: _loading ? null : _checkIn,
                icon: const Icon(Icons.login),
                label: _loading ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('CHECK IN', style: TextStyle(fontSize: 18)),
              ),
            ),
          if (_checkedIn) ...[
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Work Details', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 12),
                    TextField(controller: _workController, decoration: const InputDecoration(labelText: 'Work Performed'), maxLines: 3),
                    const SizedBox(height: 12),
                    TextField(controller: _partsController, decoration: const InputDecoration(labelText: 'Parts Used'), maxLines: 2),
                    const SizedBox(height: 12),
                    TextField(controller: _nextActionController, decoration: const InputDecoration(labelText: 'Next Action'), maxLines: 2),
                    const SizedBox(height: 12),
                    TextField(controller: _remarksController, decoration: const InputDecoration(labelText: 'Remarks'), maxLines: 2),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              height: 56,
              child: FilledButton.icon(
                onPressed: _loading ? null : _checkOut,
                icon: const Icon(Icons.logout),
                label: _loading ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('CHECK OUT', style: TextStyle(fontSize: 18)),
                style: FilledButton.styleFrom(backgroundColor: AppTheme.accentColor),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
