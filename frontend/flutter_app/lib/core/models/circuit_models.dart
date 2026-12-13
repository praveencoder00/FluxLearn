enum CircuitCategory { analog, digital, miniProjects }

enum LearningStage { understand, construct, simulate, master, build }

enum DifficultyLevel { beginner, intermediate, applied }

class ComponentSpec {
  final String name;
  final String symbolCode;
  final String role;
  final String typicalValue;

  const ComponentSpec({
    required this.name,
    required this.symbolCode,
    required this.role,
    required this.typicalValue,
  });
}

class CalculationExample {
  final String title;
  final String problemStatement;
  final List<String> given;
  final String formula;
  final List<String> substitutionSteps;
  final String finalResult;
  final String standardPartChoice;
  final String parameterEffect;

  const CalculationExample({
    required this.title,
    required this.problemStatement,
    required this.given,
    required this.formula,
    required this.substitutionSteps,
    required this.finalResult,
    required this.standardPartChoice,
    required this.parameterEffect,
  });
}

class QuizQuestion {
  final String id;
  final String prompt;
  final List<String> options;
  final int correctIndex;
  final String explanation;
  final String expectedSimulatorOutcome;

  const QuizQuestion({
    required this.id,
    required this.prompt,
    required this.options,
    required this.correctIndex,
    required this.explanation,
    required this.expectedSimulatorOutcome,
  });
}

class WhatIfExperiment {
  final String title;
  final String action;
  final String predictionPrompt;
  final String expectedObservation;

  const WhatIfExperiment({
    required this.title,
    required this.action,
    required this.predictionPrompt,
    required this.expectedObservation,
  });
}

class CircuitDefinition {
  final String id;
  final String route;
  final CircuitCategory category;
  final String title;
  final String shortTitle;
  final String subtitle;
  final DifficultyLevel difficulty;
  final String estimatedMinutes;
  final String whatItIs;
  final String whyUsed;
  final String howItWorks;
  final List<String> realWorldApplications;
  final List<String> keyConcepts;
  final List<ComponentSpec> components;
  final List<String> connectionSteps;
  final List<CalculationExample> calculations;
  final List<WhatIfExperiment> whatIfExperiments;
  final List<QuizQuestion> quiz;

  const CircuitDefinition({
    required this.id,
    required this.route,
    required this.category,
    required this.title,
    required this.shortTitle,
    required this.subtitle,
    required this.difficulty,
    required this.estimatedMinutes,
    required this.whatItIs,
    required this.whyUsed,
    required this.howItWorks,
    required this.realWorldApplications,
    required this.keyConcepts,
    required this.components,
    required this.connectionSteps,
    required this.calculations,
    required this.whatIfExperiments,
    required this.quiz,
  });
}
