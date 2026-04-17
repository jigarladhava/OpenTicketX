import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import 'ticket_detail_screen.dart';

class TicketListScreen extends StatefulWidget {
  const TicketListScreen({super.key});

  @override
  State<TicketListScreen> createState() => _TicketListScreenState();
}

class _TicketListScreenState extends State<TicketListScreen> {
  List<dynamic> _tickets = [];
  bool _loading = true;
  int _page = 1;
  int _total = 0;
  String? _statusFilter;

  @override
  void initState() {
    super.initState();
    _fetchTickets();
  }

  Future<void> _fetchTickets({int page = 1}) async {
    setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      final params = <String, dynamic>{'page': page, 'limit': 20};
      if (_statusFilter != null) params['status'] = _statusFilter!;

      final response = await api.get('/tickets', queryParameters: params);
      setState(() {
        _tickets = response['data'] as List<dynamic>;
        _total = response['meta']['total'] as int;
        _page = page;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: () => _fetchTickets(page: 1),
      child: Column(
        children: [
          SizedBox(
            height: 48,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: FilterChip(label: const Text('All'), selected: _statusFilter == null, onSelected: (_) { setState(() => _statusFilter = null); _fetchTickets(page: 1); }),
                ),
                ...['NEW', 'ASSIGNED', 'UNDER_RECTIFICATION', 'WAITING', 'RESOLVED'].map((s) => Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: FilterChip(label: Text(s.replaceAll('_', ' ')), selected: _statusFilter == s, onSelected: (_) { setState(() => _statusFilter = s); _fetchTickets(page: 1); }),
                )),
              ],
            ),
          ),
          Expanded(
            child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _tickets.isEmpty
                ? const Center(child: Text('No tickets found'))
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _tickets.length,
                    itemBuilder: (context, index) {
                      final ticket = _tickets[index] as Map<String, dynamic>;
                      return _buildTicketCard(ticket);
                    },
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildTicketCard(Map<String, dynamic> ticket) {
    final slaStatus = ticket['slaStatus'] as String? ?? 'ON_TRACK';
    final status = ticket['status'] as String? ?? 'NEW';
    final priority = ticket['priority'] as String? ?? 'MEDIUM';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        onTap: () {
          Navigator.push(context, MaterialPageRoute(builder: (_) => TicketDetailScreen(ticketId: ticket['id']))).then((_) => _fetchTickets(page: _page));
        },
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Text(ticket['ticketNumber'] ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(color: AppTheme.getPriorityColor(priority), borderRadius: BorderRadius.circular(4)),
                  child: Text(priority, style: const TextStyle(color: Colors.white, fontSize: 11)),
                ),
              ]),
              const SizedBox(height: 8),
              Text(ticket['subject'] ?? '', style: const TextStyle(fontSize: 16), maxLines: 2, overflow: TextOverflow.ellipsis),
              const SizedBox(height: 12),
              Row(children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(color: AppTheme.getStatusColor(status), borderRadius: BorderRadius.circular(4)),
                  child: Text(status.replaceAll('_', ' '), style: const TextStyle(color: Colors.white, fontSize: 11)),
                ),
                const SizedBox(width: 8),
                Icon(Icons.circle, size: 8, color: AppTheme.getSlaColor(slaStatus)),
                const SizedBox(width: 4),
                Text('SLA: $slaStatus', style: TextStyle(fontSize: 12, color: AppTheme.getSlaColor(slaStatus))),
              ]),
            ],
          ),
        ),
      ),
    );
  }
}
