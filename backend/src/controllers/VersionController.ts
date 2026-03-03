import { Request, Response } from "express";
import * as path from "path";
import * as fs from "fs";
import Version from "../models/Versions";

const getPackageVersion = (): string => {
  try {
    const pkgPath = path.resolve(__dirname, "..", "..", "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    return pkg.version || "0.0.0";
  } catch {
    return "0.0.0";
  }
};

export const index = async (req: Request, res: Response): Promise<Response> => {
    return res.status(200).json({
        version: `v${getPackageVersion()}`
    });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
    const version = await Version.findByPk(1);
    version.versionFrontend = req.body.version;
    await version.save();

    return res.status(200).json({
        version: version.versionFrontend
    });
};
