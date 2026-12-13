import 'package:flutter/material.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';

void main() {
  runApp(const CircuitLabApp());
}

class CircuitLabApp extends StatefulWidget {
  const CircuitLabApp({super.key});

  @override
  State<CircuitLabApp> createState() => _CircuitLabAppState();
}

class _CircuitLabAppState extends State<CircuitLabApp> {
  ThemeMode _themeMode = ThemeMode.dark;

  void _toggleTheme() {
    setState(() {
      _themeMode =
          _themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'FluxLearn — Virtual Electronics Laboratory',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: _themeMode,
      initialRoute: '/',
      onGenerateRoute: (settings) => AppRouter.onGenerateRoute(
        settings,
        onToggleTheme: _toggleTheme,
      ),
    );
  }
}
