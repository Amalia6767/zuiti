/**
 * OCR 截图识别 - 白皮书：语境瞬时提取
 * 无痕模式：仅内存处理，不落库
 */
import express from 'express';
import multer from 'multer';
import Tesseract from 'tesseract.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

export function ocrRouter() {
  const router = express.Router();

  router.post('/', upload.single('image'), async (req, res) => {
    try {
      if (!req.file || !req.file.buffer) {
        return res.status(400).json({ error: '请上传图片' });
      }
      const { data } = await Tesseract.recognize(req.file.buffer, 'chi_sim+eng', {
        logger: () => {},
      });
      const text = (data?.text || '').trim();
      res.json({ text });
    } catch (err) {
      console.error('ocr error', err);
      res.status(500).json({ error: err.message || 'OCR 识别失败' });
    }
  });

  return router;
}
