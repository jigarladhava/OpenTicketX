import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../site_visits/check_in_screen.dart';

class TicketDetailScreen extends StatefulWidget {
  final String ticketId;

  const TicketDetailScreen({super.key, required this.ticketId});

  @override
  State<TicketDetailScreen> createState() => _TicketDetailScreenState();
}

class _TicketDetailScreenState extends State<TicketDetailScreen> {
  Map<String, dynamic>? _ticket;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _fetchTicket();
  }

  Future<void> _fetchTicket() async {
    try {
      final api = context.read<ApiClient>();
      final data = await api.get('/tickets/${widget.ticketId}');
      setState(() { _ticket = data; _loading = false; });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _transitionStatus(String status) async {
    try {
      final api = context.read<ApiClient>();
      await api.patch('/tickets/${widget.ticketId}/status', body: {'status': status});
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Status changed to $status')));
      _fetchTicket();
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString()), backgroundColor: AppTheme.dangerColor));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_ticket?['ticketNumber'] ?? 'Ticket')),
      body: _loading
        ? const Center(child: CircularProgressIndicator())
        : _ticket == null
          ? const Center(child: Text('Failed to load ticket'))
          : RefreshIndicator(
              onRefresh: _fetchTicket,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  _buildHeader(),
                  const SizedBox(height: 16),
                  _buildSlaTimers(),
                  const SizedBox(height: 16),
                  _buildDetails(),
                  const SizedBox(height: 16),
                  _buildInstruments(),
                  const SizedBox(height: 24),
                  _buildActions(),
                ],
              ),
            ),
    );
  }

  Widget _buildHeader() {
    final status = _ticket!['status'] as String? ?? '';
    final priority = _ticket!['priority'] as String? ?? 'MEDIUM';
    final slaStatus = _ticket!['slaStatus'] as String? ?? 'ON_TRACK';

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(_ticket!['subject'] ?? '', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            Row(children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(color: AppTheme.getStatusColor(status), borderRadius: BorderRadius.circular(6)),
                child: Text(status.replaceAll('_', ' '), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(color: AppTheme.getPriorityColor(priority), borderRadius: BorderRadius.circular(6)),
                child: Text(priority, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
              ),
              const SizedBox(width: 8),
              Row(children: [
                Icon(Icons.circle, size: 10, color: AppTheme.getSlaColor(slaStatus)),
                const SizedBox(width: 4),
                Text('SLA: $slaStatus', style: TextStyle(color: AppTheme.getSlaColor(slaStatus), fontWeight: FontWeight.w600)),
              ]),
            ]),
            if (_ticket!['description'] != null) ...[
              const SizedBox(height: 12),
              Text(_ticket!['description'], style: const TextStyle(color: Colors.grey)),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildSlaTimers() {
    final timers = _ticket!['slaTimers'] as List<dynamic>? ?? [];
    if (timers.isEmpty) return const SizedBox.shrink();

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('SLA Timers', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            ...timers.map((t) {
              final timer = t as Map<String, dynamic>;
              final elapsed = (timer['elapsedHours'] as num?)?.toDouble() ?? 0;
              final target = (timer['targetHours'] as num?)?.toDouble() ?? 1;
              final status = timer['status'] as String? ?? 'ON_TRACK';
              final percent = (elapsed / target).clamp(0.0, 1.0);

              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [
                      Text(timer['slaDimension'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600)),
                      const Spacer(),
                      Text('${elapsed.toStringAsFixed(1)} / ${target}h',
                        style: TextStyle(color: AppTheme.getSlaColor(status), fontWeight: FontWeight.w600)),
                    ]),
                    const SizedBox(height: 4),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: LinearProgressIndicator(
                        value: percent,
                        backgroundColor: Colors.grey.shade200,
                        valueColor: AlwaysStoppedAnimation(AppTheme.getSlaColor(status)),
                        minHeight: 8,
                      ),
                    ),
                  ],
                ),
              );
            }),
          ],
        ),
      ),
    );
  }

  Widget _buildDetails() {
    final contract = _ticket!['contract'] as Map<String, dynamic>?;
    final vendor = _ticket!['vendor'] as Map<String, dynamic>?;
    final site = _ticket!['siteLocation'] as Map<String, dynamic>?;
    final engineer = _ticket!['assignedFieldEngineer'] as Map<String, dynamic>?;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Details', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            if (contract != null) _buildDetailRow('Contract', contract['contractNumber'] ?? '-'),
            if (vendor != null) _buildDetailRow('Vendor', vendor['vendorName'] ?? '-'),
            if (site != null) _buildDetailRow('Site', site['siteName'] ?? '-'),
            if (engineer != null) _buildDetailRow('Engineer', '${engineer['firstName'] ?? ''} ${engineer['lastName'] ?? ''}'),
            _buildDetailRow('Failure Type', _ticket!['failureType']?.toString().replaceAll('_', ' ') ?? '-'),
            _buildDetailRow('Created', _formatDate(_ticket!['createdAt'])),
          ],
        ),
      ),
    );
  }

  Widget _buildDetailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 100, child: Text(label, style: const TextStyle(color: Colors.grey))),
          Expanded(child: Text(value, style: const TextStyle(fontWeight: FontWeight.w500))),
        ],
      ),
    );
  }

  Widget _buildInstruments() {
    final instruments = _ticket!['instruments'] as List<dynamic>? ?? [];
    if (instruments.isEmpty) return const SizedBox.shrink();

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Affected Instruments', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            ...instruments.map((i) {
              final inst = i['instrument'] as Map<String, dynamic>? ?? {};
              return ListTile(
                dense: true,
                leading: const Icon(Icons.precision_manufacturing),
                title: Text(inst['instrumentName'] ?? ''),
                subtitle: Text(inst['instrumentCode'] ?? ''),
              );
            }),
          ],
        ),
      ),
    );
  }

  Widget _buildActions() {
    final status = _ticket!['status'] as String? ?? '';

    return Column(
      children: [
        if (status == 'ASSIGNED' || status == 'SITE_VISIT_STARTED')
          SizedBox(
            width: double.infinity,
            height: 48,
            child: FilledButton.icon(
              onPressed: () {
                Navigator.push(context, MaterialPageRoute(builder: (_) => CheckInScreen(ticketId: widget.ticketId, ticket: _ticket!))).then((_) => _fetchTicket());
              },
              icon: const Icon(Icons.location_on),
              label: const Text('Check In / Site Visit'),
            ),
          ),
        if (status == 'SITE_VISIT_STARTED') ...[
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: OutlinedButton.icon(
              onPressed: () => _transitionStatus('UNDER_RECTIFICATION'),
              icon: const Icon(Icons.build),
              label: const Text('Start Rectification'),
            ),
          ),
        ],
        if (status == 'UNDER_RECTIFICATION') ...[
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: FilledButton.icon(
              onPressed: () => _transitionStatus('RESOLVED'),
              icon: const Icon(Icons.check_circle),
              label: const Text('Mark Resolved'),
              style: FilledButton.styleFrom(backgroundColor: AppTheme.successColor),
            ),
          ),
        ],
      ],
    );
  }

  String _formatDate(dynamic dateStr) {
    if (dateStr == null) return '-';
    try {
      final date = DateTime.parse(dateStr.toString());
      return '${date.day}/${date.month}/${date.year} ${date.hour}:${date.minute.toString().padLeft(2, '0')}';
    } catch (_) {
      return dateStr.toString();
    }
  }
}
