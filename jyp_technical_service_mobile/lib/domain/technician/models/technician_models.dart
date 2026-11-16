class TechWallet {
  final double currentBalance;
  final double blockedBalance;
  final double totalEarnings;
  final List<WalletTransaction> transactions;

  const TechWallet({
    required this.currentBalance,
    this.blockedBalance = 0.0,
    required this.totalEarnings,
    this.transactions = const [],
  });

  TechWallet copyWith({
    double? currentBalance,
    double? blockedBalance,
    double? totalEarnings,
    List<WalletTransaction>? transactions,
  }) {
    return TechWallet(
      currentBalance: currentBalance ?? this.currentBalance,
      blockedBalance: blockedBalance ?? this.blockedBalance,
      totalEarnings: totalEarnings ?? this.totalEarnings,
      transactions: transactions ?? this.transactions,
    );
  }

  double get pendingCommission => blockedBalance;
  double get totalEarnedThisMonth => totalEarnings;
}

enum TransactionType {
  recharge,
  commissionDeduction,
  jobEarning,
  withdrawal;

  String get label {
    switch (this) {
      case TransactionType.recharge:
        return 'Recarga de Saldo';
      case TransactionType.commissionDeduction:
        return 'Comisión por Servicio';
      case TransactionType.jobEarning:
        return 'Ingreso por Trabajo';
      case TransactionType.withdrawal:
        return 'Retiro a Cuenta';
    }
  }

  bool get isPositive =>
      this == TransactionType.recharge || this == TransactionType.jobEarning;
}

class WalletTransaction {
  final String id;
  final String title;
  final double amount;
  final TransactionType type;
  final DateTime date;
  final String paymentMethod; // 'Yape', 'Plin', 'Tarjeta', 'App'

  const WalletTransaction({
    required this.id,
    required this.title,
    required this.amount,
    required this.type,
    required this.date,
    required this.paymentMethod,
  });
}

class TechStats {
  final int completedJobs;
  final double rating;
  final int reviewsCount;
  final double acceptanceRate;
  final int onTimeDeliveries;

  const TechStats({
    required this.completedJobs,
    required this.rating,
    required this.reviewsCount,
    this.acceptanceRate = 98.5,
    this.onTimeDeliveries = 100,
  });
}
