import 'dart:io';
import 'package:image_picker/image_picker.dart';

class CameraService {
  final ImagePicker _picker = ImagePicker();

  Future<File?> capturePhoto() async {
    try {
      final XFile? photo = await _picker.pickImage(
        source: ImageSource.camera,
        maxWidth: 1920,
        maxHeight: 1080,
        imageQuality: 85,
      );
      if (photo == null) return null;
      return File(photo.path);
    } catch (_) {
      return null;
    }
  }

  Future<File?> pickFromGallery() async {
    try {
      final XFile? image = await _picker.pickImage(
        source: ImageSource.gallery,
        maxWidth: 1920,
        maxHeight: 1080,
        imageQuality: 85,
      );
      if (image == null) return null;
      return File(image.path);
    } catch (_) {
      return null;
    }
  }

  Future<List<File>> captureMultiple(int maxCount) async {
    try {
      final List<XFile> images = await _picker.pickMultiImage(
        maxWidth: 1920,
        maxHeight: 1080,
        imageQuality: 85,
      );
      if (images.isEmpty) return [];
      final limited = images.take(maxCount).toList();
      return limited.map((xFile) => File(xFile.path)).toList();
    } catch (_) {
      return [];
    }
  }

  Map<String, dynamic>? extractBasicExif(File file) {
    final stat = file.statSync();
    return {
      'fileName': file.path.split('/').last,
      'fileSize': stat.size,
      'modified': stat.modified.toIso8601String(),
    };
  }

  String generateFilePath(String ticketId, String originalName) {
    final timestamp = DateTime.now().millisecondsSinceEpoch;
    return 'tickets/$ticketId/${timestamp}_$originalName';
  }
}
