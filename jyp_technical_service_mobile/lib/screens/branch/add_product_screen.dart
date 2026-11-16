import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class AddProductScreen extends ConsumerStatefulWidget {
  const AddProductScreen({super.key});

  @override
  ConsumerState<AddProductScreen> createState() => _AddProductScreenState();
}

class _AddProductScreenState extends ConsumerState<AddProductScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _priceController = TextEditingController();
  final _originalPriceController = TextEditingController();
  final _stockController = TextEditingController(text: '10');
  final _descriptionController = TextEditingController();
  String _selectedCategory = 'RAM';
  bool _isLoading = false;

  final List<String> _categories = [
    'RAM',
    'Almacenamiento',
    'Fuentes',
    'Coolers',
    'Placas',
    'Accesorios',
  ];

  @override
  void dispose() {
    _nameController.dispose();
    _priceController.dispose();
    _originalPriceController.dispose();
    _stockController.dispose();
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _handleSave() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isLoading = true);

    final user = ref.read(authProvider).user;
    final product = Product(
      id: 'prod_${DateTime.now().millisecondsSinceEpoch}',
      branchId: user?.branchId ?? '',
      branchName: user?.fullName ?? '',
      name: _nameController.text.trim(),
      description: _descriptionController.text.trim(),
      price: double.tryParse(_priceController.text) ?? 0,
      originalPrice: double.tryParse(_originalPriceController.text),
      stock: int.tryParse(_stockController.text) ?? 0,
      category: _selectedCategory,
      imageUrl: '',
      rating: 0,
      isFeatured: false,
    );

    await ref.read(storeProvider.notifier).addProduct(product);

    if (mounted) {
      setState(() => _isLoading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('¡Producto añadido exitosamente al catálogo de la sucursal!')),
      );
      context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const JypAppBar(
        title: 'Nuevo Producto en Tienda',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Form(
          key: _formKey,
          child: ListView(
            padding: const EdgeInsets.all(20),
            children: [
              // Photo mock box
              GestureDetector(
                onTap: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Foto del producto seleccionada')),
                  );
                },
                child: Container(
                  height: 150,
                  decoration: BoxDecoration(
                    color: AppColors.surface1,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: const Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.add_photo_alternate_outlined, color: AppColors.primary, size: 40),
                      SizedBox(height: 8),
                      Text('Subir Imagen del Producto', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                      SizedBox(height: 4),
                      Text('Formatos JPG, PNG hasta 5MB', style: TextStyle(color: AppColors.textMuted, fontSize: 11)),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),

              // Product Name
              JypTextField(
                label: 'Nombre del Producto / Modelo',
                hint: 'Ej: SSD Kingston NV2 1TB PCIe 4.0',
                controller: _nameController,
                prefixIcon: Icons.devices_other_rounded,
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return 'Ingresa el nombre del producto';
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // Category
              Text(
                'CATEGORÍA',
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.1,
                    ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _categories.map((c) {
                  final isSelected = _selectedCategory == c;
                  return ChoiceChip(
                    label: Text(c),
                    selected: isSelected,
                    onSelected: (val) {
                      if (val) setState(() => _selectedCategory = c);
                    },
                    selectedColor: AppColors.primary,
                    backgroundColor: AppColors.surface1,
                    labelStyle: TextStyle(
                      color: isSelected ? const Color(0xFF001A00) : AppColors.textPrimary,
                      fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),

              // Prices & Stock row
              Row(
                children: [
                  Expanded(
                    child: JypTextField(
                      label: 'Precio Venta (S/.)',
                      hint: '180.00',
                      controller: _priceController,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      prefixIcon: Icons.monetization_on_outlined,
                      validator: (v) {
                        if (v == null || double.tryParse(v) == null) return 'Precio válido';
                        return null;
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: JypTextField(
                      label: 'Stock Inicial',
                      hint: '10',
                      controller: _stockController,
                      keyboardType: TextInputType.number,
                      prefixIcon: Icons.inventory_2_outlined,
                      validator: (v) {
                        if (v == null || int.tryParse(v) == null) return 'Stock válido';
                        return null;
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Description
              JypTextField(
                label: 'Descripción y Especificaciones Técnicas',
                hint: 'Detalles de velocidad, garantía, interfaz, compatibilidad...',
                controller: _descriptionController,
                maxLines: 4,
                validator: (v) {
                  if (v == null || v.trim().length < 5) return 'Ingresa una descripción';
                  return null;
                },
              ),
              const SizedBox(height: 30),

              // Save Button
              JypButton(
                label: 'Guardar y Publicar en Sucursal',
                icon: Icons.check_circle_rounded,
                isLoading: _isLoading,
                onPressed: _handleSave,
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }
}
