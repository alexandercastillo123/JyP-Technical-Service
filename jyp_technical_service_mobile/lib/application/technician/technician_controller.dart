import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/technician/models/technician_models.dart';
import '../../domain/technician/repositories/technician_repository.dart';

class TechState {
  final TechWallet? wallet;
  final TechStats? stats;
  final bool isAvailable;
  final bool isLoading;
  final String? error;

  const TechState({
    this.wallet,
    this.stats,
    this.isAvailable = true,
    this.isLoading = false,
    this.error,
  });

  TechState copyWith({
    TechWallet? wallet,
    TechStats? stats,
    bool? isAvailable,
    bool? isLoading,
    String? error,
  }) {
    return TechState(
      wallet: wallet ?? this.wallet,
      stats: stats ?? this.stats,
      isAvailable: isAvailable ?? this.isAvailable,
      isLoading: isLoading ?? this.isLoading,
      error: error,
    );
  }
}

class TechnicianController extends StateNotifier<TechState> {
  final ITechnicianRepository _repository;

  TechnicianController(this._repository) : super(const TechState()) {
    init();
  }

  Future<void> init() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final wallet = await _repository.getWallet('');
      final stats = await _repository.getStats('');
      state = state.copyWith(
        wallet: wallet,
        stats: stats,
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  void toggleAvailability(bool val) {
    state = state.copyWith(isAvailable: val);
    _repository.toggleAvailability('', val);
  }

  Future<bool> rechargeBalance(double amount, String paymentMethod) async {
    state = state.copyWith(isLoading: true);
    try {
      final updatedWallet = await _repository.rechargeBalance(
        technicianId: '',
        amount: amount,
        paymentMethod: paymentMethod,
      );
      state = state.copyWith(wallet: updatedWallet, isLoading: false);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  Future<bool> rechargeWallet(double amount) {
    return rechargeBalance(amount, 'Yape');
  }
}
