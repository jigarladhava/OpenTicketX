import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/auth/auth_service.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../tickets/ticket_list_screen.dart';
import '../tickets/ticket_detail_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _currentIndex = 0;
  Map<String, dynamic>? _dashboardStats;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadDashboard();
  }

  Future<void> _loadDashboard() async {
    try {
      final api = context.read<ApiClient>();
      final stats = await api.get('/tickets/dashboard');
      final normalized = _normalizeDashboard(stats);
      setState(() {
        _dashboardStats = normalized;
        _loading = false;
      });
    } catch (e) {
      setState(() => _loading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to load dashboard: ${e.toString()}'),
            backgroundColor: AppTheme.dangerColor,
          ),
        );
      }
    }
  }

  Map<String, dynamic> _normalizeDashboard(Map<String, dynamic> stats) {
    if (stats.containsKey('kpis') || stats.containsKey('sla') || stats.containsKey('tickets') || stats.containsKey('recentTickets')) {
      return stats;
    }

    final sla = stats['sla'] as Map<String, dynamic>? ?? {};

    return {
      'kpis': {
        'activeTickets': _asInt(stats['totalActive']),
      },
      'sla': {
        'warning': _asInt(sla['warning']),
        'breached': _asInt(sla['breached']),
      },
      'tickets': {
        'resolvedToday': _asInt(stats['totalResolvedThisMonth']),
      },
      'recentTickets': stats['recentTickets'] ?? stats['tickets'] ?? [],
    };
  }

  int _asInt(dynamic value) {
    if (value == null) return 0;
    if (value is int) return value;
    if (value is double) return value.toInt();
    if (value is String) return int.tryParse(value) ?? 0;
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthService>();
    final screens = [
      _buildDashboardTab(),
      const TicketListScreen(),
      _buildProfileTab(auth),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Maintenance Tickets'),
        actions: [
          IconButton(icon: const Icon(Icons.notifications_outlined), onPressed: () {}),
        ],
      ),
      body: screens[_currentIndex],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (i) => setState(() => _currentIndex = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.dashboard_outlined), selectedIcon: Icon(Icons.dashboard), label: 'Dashboard'),
          NavigationDestination(icon: Icon(Icons.confirmation_number_outlined), selectedIcon: Icon(Icons.confirmation_number), label: 'Tickets'),
          NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }

  Widget _buildDashboardTab() {
    if (_loading) return const Center(child: CircularProgressIndicator());

    final kpis = _dashboardStats?['kpis'] as Map<String, dynamic>? ?? {};
    final sla = _dashboardStats?['sla'] as Map<String, dynamic>? ?? {};
    final tickets = _dashboardStats?['tickets'] as Map<String, dynamic>? ?? {};
    final recent = _dashboardStats?['recentTickets'] as List<dynamic>? ?? [];

    return RefreshIndicator(
      onRefresh: _loadDashboard,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Good ${_greeting()}, ${context.read<AuthService>().userName ?? 'User'}',
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          Row(children: [
            _buildStatCard('Active', kpis['activeTickets'] ?? 0, Icons.confirmation_number, AppTheme.primaryColor),
            const SizedBox(width: 12),
            _buildStatCard('SLA Warning', sla['warning'] ?? 0, Icons.warning_amber, AppTheme.warningColor),
          ]),
          const SizedBox(height: 12),
          Row(children: [
            _buildStatCard('Breached', sla['breached'] ?? 0, Icons.error_outline, AppTheme.dangerColor),
            const SizedBox(width: 12),
            _buildStatCard('Resolved Today', tickets['resolvedToday'] ?? 0, Icons.check_circle_outline, AppTheme.successColor),
          ]),
          const SizedBox(height: 24),
          Text('My Tickets', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
          const SizedBox(height: 12),
          ...recent.take(5).map((t) => _buildTicketCard(t as Map<String, dynamic>)),
        ],
      ),
    );
  }

  Widget _buildStatCard(String label, int value, IconData icon, Color color) {
    return Expanded(
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Icon(icon, color: color, size: 24),
                const Spacer(),
                Text('$value', style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: color)),
              ]),
              const SizedBox(height: 8),
              Text(label, style: const TextStyle(color: Colors.grey, fontSize: 14)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTicketCard(Map<String, dynamic> ticket) {
    final slaStatus = ticket['slaStatus'] as String? ?? 'ON_TRACK';
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: ListTile(
        title: Text(ticket['subject'] ?? '', maxLines: 1, overflow: TextOverflow.ellipsis),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 4),
            Row(children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(color: AppTheme.getStatusColor(ticket['status'] ?? ''), borderRadius: BorderRadius.circular(4)),
                child: Text(ticket['status'] ?? '', style: const TextStyle(color: Colors.white, fontSize: 11)),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(color: AppTheme.getSlaColor(slaStatus).withValues(alpha: 0.1), borderRadius: BorderRadius.circular(4)),
                child: Text('SLA: $slaStatus', style: TextStyle(color: AppTheme.getSlaColor(slaStatus), fontSize: 11)),
              ),
            ]),
          ],
        ),
        trailing: const Icon(Icons.chevron_right),
        onTap: () {
          Navigator.push(context, MaterialPageRoute(builder: (_) => TicketDetailScreen(ticketId: ticket['id'])));
        },
      ),
    );
  }

  Widget _buildProfileTab(AuthService auth) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(children: [
              const CircleAvatar(radius: 40, child: Icon(Icons.person, size: 40)),
              const SizedBox(height: 16),
              Text(auth.userName ?? 'User', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              Text(auth.userEmail ?? '', style: const TextStyle(color: Colors.grey)),
            ]),
          ),
        ),
        const SizedBox(height: 16),
        Card(child: ListTile(leading: const Icon(Icons.logout), title: const Text('Logout'), onTap: () => auth.logout())),
      ],
    );
  }

  String _greeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Morning';
    if (hour < 17) return 'Afternoon';
    return 'Evening';
  }
}
