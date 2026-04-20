import 'package:flutter/material.dart';

class AppTheme {
  static const Color primaryColor = Color(0xFF1A365D);
  static const Color accentColor = Color(0xFFED8936);
  static const Color successColor = Color(0xFF389E0D);
  static const Color warningColor = Color(0xFFFA8C16);
  static const Color dangerColor = Color(0xFFCF1322);

  static ThemeData lightTheme = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(
      seedColor: primaryColor,
      primary: primaryColor,
      secondary: accentColor,
      error: dangerColor,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: primaryColor,
      foregroundColor: Colors.white,
      elevation: 0,
    ),
    floatingActionButtonTheme: const FloatingActionButtonThemeData(
      backgroundColor: accentColor,
      foregroundColor: Colors.white,
    ),
    cardTheme: CardThemeData(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
    inputDecorationTheme: InputDecorationTheme(
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
      filled: true,
      fillColor: Colors.grey.shade50,
    ),
  );

  static Color getSlaColor(String status) {
    switch (status) {
      case 'ON_TRACK':
        return successColor;
      case 'WARNING':
        return warningColor;
      case 'BREACHED':
        return dangerColor;
      default:
        return Colors.grey;
    }
  }

  static Color getPriorityColor(String priority) {
    switch (priority) {
      case 'LOW':
        return Colors.grey;
      case 'MEDIUM':
        return Colors.blue;
      case 'HIGH':
        return Colors.orange;
      case 'CRITICAL':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  static Color getStatusColor(String status) {
    switch (status) {
      case 'NEW':
        return Colors.blue;
      case 'ASSIGNED':
        return Colors.cyan;
      case 'SITE_VISIT_STARTED':
        return Colors.indigo;
      case 'UNDER_RECTIFICATION':
        return Colors.orange;
      case 'WAITING':
        return Colors.amber;
      case 'RESOLVED':
        return Colors.green;
      case 'VERIFIED':
        return Colors.lightGreen;
      case 'CLOSED':
        return Colors.grey;
      default:
        return Colors.grey;
    }
  }
}
