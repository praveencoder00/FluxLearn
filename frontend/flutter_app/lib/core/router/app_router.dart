import 'package:flutter/material.dart';
import '../models/circuit_models.dart';
import '../../data/circuit_catalog.dart';
import '../../features/analog/pages/analog_overview_page.dart';
import '../../features/builder/builder_page.dart';
import '../../features/catalog/pages/category_overview_page.dart';
import '../../features/home/pages/home_page.dart';
import '../../features/learning/pages/circuit_learning_page.dart';
import '../../features/level0/level0_page.dart';
import '../../shared/layouts/app_shell.dart';

class AppRouter {
  AppRouter._();

  static Route<dynamic> onGenerateRoute(
    RouteSettings settings, {
    required VoidCallback onToggleTheme,
  }) {
    final routeName = settings.name ?? '/';
    Widget page;

    if (routeName == '/' || routeName.isEmpty) {
      page = const HomePage();
    } else if (routeName == '/level-0') {
      page = const Level0Page();
    } else if (routeName == '/analog') {
      page = const AnalogOverviewPage();
    } else if (routeName == '/analog/build-your-own') {
      page = const BuilderPage(category: CircuitCategory.analog);
    } else if (routeName == '/digital') {
      page = const CategoryOverviewPage(category: CircuitCategory.digital);
    } else if (routeName == '/digital/build-your-own' || routeName == '/digital/build-logic-diagram') {
      page = const BuilderPage(
        category: CircuitCategory.digital,
        initialDigitalMode: DigitalBuildMode.logicDiagram,
      );
    } else if (routeName == '/digital/build-board-sim') {
      page = const BuilderPage(
        category: CircuitCategory.digital,
        initialDigitalMode: DigitalBuildMode.boardSim,
      );
    } else if (routeName == '/mini-projects') {
      page = const CategoryOverviewPage(category: CircuitCategory.miniProjects);
    } else if (routeName == '/mini-projects/build-your-own') {
      page = const BuilderPage(category: CircuitCategory.miniProjects);
    } else {
      final circuit = CircuitCatalog.byRoute(routeName);
      if (circuit != null) {
        page = CircuitLearningPage(circuit: circuit);
      } else {
        page = const HomePage();
      }
    }

    return MaterialPageRoute(
      settings: RouteSettings(name: routeName),
      builder: (_) => AppShell(
        currentRoute: routeName,
        onToggleTheme: onToggleTheme,
        body: page,
      ),
    );
  }
}
