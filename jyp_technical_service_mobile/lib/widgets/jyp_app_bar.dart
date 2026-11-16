import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

class JypAppBar extends StatelessWidget implements PreferredSizeWidget {
  final String title;
  final List<Widget>? actions;
  final bool showBackButton;
  final Widget? leading;

  const JypAppBar({
    super.key,
    required this.title,
    this.actions,
    bool? showBack,
    bool? showBackButton,
    this.leading,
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
                onPressed: () => Navigator.of(context).maybePop(),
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
