import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../theme/app_theme.dart';

class JypAppBar extends StatelessWidget implements PreferredSizeWidget {
  final String title;
  final List<Widget>? actions;
  final bool showBackButton;
  final Widget? leading;

  /// Ruta de escape cuando la pantalla se abrió como ruta inicial (deep link,
  /// notificación) y no hay stack al que hacer pop.
  final String? fallbackRoute;

  const JypAppBar({
    super.key,
    required this.title,
    this.actions,
    bool? showBack,
    bool? showBackButton,
    this.leading,
    this.fallbackRoute,
  }) : showBackButton = showBack ?? showBackButton ?? true;

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      title: Text(title),
      leading: showBackButton
          ? leading ??
              IconButton(
                onPressed: () {
                  final navigator = Navigator.of(context);
                  if (navigator.canPop()) {
                    navigator.pop();
                  } else if (fallbackRoute != null) {
                    context.go(fallbackRoute!);
                  }
                },
                icon: Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: AppColors.surface2,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.arrow_back_ios_new_rounded, size: 18),
                ),
              )
          : null,
      actions: actions,
    );
  }
}
