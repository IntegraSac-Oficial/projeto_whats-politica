import { Request, Response } from "express";
import AttendanceCategory from "../models/AttendanceCategory";
import AppError from "../errors/AppError";

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const categories = await AttendanceCategory.findAll({
    where: { companyId },
    order: [["name", "ASC"]]
  });
  return res.json(categories);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const { name, color } = req.body;
  if (!name || !name.trim()) throw new AppError("Nome é obrigatório");
  const category = await AttendanceCategory.create({
    companyId, name: name.trim(), color: color || null, isDefault: false
  });
  return res.status(200).json(category);
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const { name, color } = req.body;
  const category = await AttendanceCategory.findOne({ where: { id, companyId } });
  if (!category) throw new AppError("Categoria não encontrada", 404);
  await category.update({ name: name?.trim() || category.name, color: color !== undefined ? color : category.color });
  return res.status(200).json(category);
};

export const remove = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const category = await AttendanceCategory.findOne({ where: { id, companyId } });
  if (!category) throw new AppError("Categoria não encontrada", 404);
  if (category.isDefault) throw new AppError("Não é possível remover categorias padrão");
  await category.destroy();
  return res.status(200).json({ message: "Categoria removida" });
};

export const seed = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const existing = await AttendanceCategory.count({ where: { companyId } });
  if (existing > 0) return res.json({ message: "Categorias já existem" });
  const defaults = [
    { name: "Saúde", color: "#f44336" },
    { name: "Educação", color: "#2196f3" },
    { name: "Infraestrutura", color: "#ff9800" },
    { name: "Segurança", color: "#9c27b0" },
    { name: "Social", color: "#4caf50" },
    { name: "Outros", color: "#607d8b" }
  ];
  await AttendanceCategory.bulkCreate(
    defaults.map(d => ({ ...d, companyId, isDefault: true }))
  );
  const categories = await AttendanceCategory.findAll({ where: { companyId }, order: [["name", "ASC"]] });
  return res.json(categories);
};
