import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class BranchListScreen extends StatelessWidget {
  const BranchListScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: JypAppBar(title: 'Sucursales y Tiendas J&P', showBackButton: false),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(padding: const EdgeInsets.all(20), children: [
          // Search
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: BoxDecoration(color: AppColors.surface1, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppColors.border)),
            child: Row(children: [
              const Icon(Icons.search_rounded, color: AppColors.textMuted),
              const SizedBox(width: 12),
              Text('Buscar sucursales...', style: Theme.of(context).textTheme.bodyMedium),
            ]),
          ),
          const SizedBox(height: 20),
          // Filter chips
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(children: [
              for (final f in ['Todos', 'Cercanos', 'Mejor valorados', 'Con stock']) 
                Padding(padding: const EdgeInsets.only(right: 8), child: FilterChip(label: Text(f), onSelected: (_) {}, selected: f=='Todos')),
            ]),
          ),
          const SizedBox(height: 20),
          for (int i = 0; i < 5; i++) Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: JypCard(
              onTap: () => context.push('/client/branches/branch_$i/catalog'),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                // Branch image placeholder
                Container(
                  height: 120, width: double.infinity,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [AppColors.branchColor.withOpacity(0.2), AppColors.primarySurface]),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Center(child: Icon(Icons.store_rounded, color: AppColors.branchColor, size: 48)),
                ),
                const SizedBox(height: 12),
                Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                  Text(['J&P Miraflores', 'J&P San Isidro', 'J&P Surco', 'J&P La Molina', 'J&P Barranco'][i], style: Theme.of(context).textTheme.titleLarge),
                  const StatusBadge(label: 'Abierto', color: AppColors.success, icon: Icons.circle),
                ]),
                const SizedBox(height: 4),
                Text(['Av. Larco 1234', 'Calle Las Flores 456', 'Av. Primavera 789', 'Av. Javier Prado 321', 'Bajada Balta 654'][i], style: Theme.of(context).textTheme.bodySmall),
                const SizedBox(height: 8),
                Row(children: [
                  RatingStars(rating: [4.8, 4.5, 4.7, 4.3, 4.9][i]),
                  const SizedBox(width: 8),
                  Text('[0.5, 1.2, 2.1, 3.4, 4.2][i] km', style: Theme.of(context).textTheme.bodySmall),
                ]),
              ]),
            ),
          ),
        ]),
      ),
    );
  }
}
