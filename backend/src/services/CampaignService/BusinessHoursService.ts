import CampaignSetting from "../../models/CampaignSetting";
import logger from "../../utils/logger";
import moment from "moment-timezone";

interface BusinessHoursConfig {
  enabled: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  daysOfWeek: number[]; // 0-6 (domingo-sábado)
  timezone: string;
}

const DEFAULT_CONFIG: BusinessHoursConfig = {
  enabled: false,
  startTime: "08:00",
  endTime: "18:00",
  daysOfWeek: [1, 2, 3, 4, 5], // Segunda a sexta
  timezone: "America/Sao_Paulo"
};

export class BusinessHoursService {
  /**
   * Obtém configuração de horários comerciais para uma empresa
   */
  static async getBusinessHoursConfig(
    companyId: number
  ): Promise<BusinessHoursConfig> {
    try {
      const settings = await CampaignSetting.findAll({
        where: { companyId },
        attributes: ["key", "value"]
      });

      const config: BusinessHoursConfig = { ...DEFAULT_CONFIG };

      settings.forEach(setting => {
        if (setting.key === "businessHoursEnabled") {
          config.enabled = setting.value === "true" || setting.value === "1";
        }
        if (setting.key === "businessHoursStart") {
          config.startTime = setting.value || DEFAULT_CONFIG.startTime;
        }
        if (setting.key === "businessHoursEnd") {
          config.endTime = setting.value || DEFAULT_CONFIG.endTime;
        }
        if (setting.key === "businessHoursDays") {
          try {
            config.daysOfWeek = JSON.parse(setting.value);
          } catch {
            config.daysOfWeek = DEFAULT_CONFIG.daysOfWeek;
          }
        }
        if (setting.key === "businessHoursTimezone") {
          config.timezone = setting.value || DEFAULT_CONFIG.timezone;
        }
      });

      return config;
    } catch (error) {
      logger.error(`Erro ao obter configuração de horários comerciais: ${error.message}`);
      return DEFAULT_CONFIG;
    }
  }

  /**
   * Verifica se está dentro do horário comercial
   */
  static async isWithinBusinessHours(companyId: number): Promise<boolean> {
    try {
      const config = await this.getBusinessHoursConfig(companyId);

      if (!config.enabled) {
        return true; // Se não está habilitado, sempre permite
      }

      const now = moment.tz(config.timezone);
      const currentDay = now.day(); // 0 = domingo, 6 = sábado
      const currentTime = now.format("HH:mm");

      // Verificar se é dia útil
      if (!config.daysOfWeek.includes(currentDay)) {
        return false;
      }

      // Verificar se está dentro do horário
      const start = moment(config.startTime, "HH:mm");
      const end = moment(config.endTime, "HH:mm");
      const current = moment(currentTime, "HH:mm");

      return current.isSameOrAfter(start) && current.isSameOrBefore(end);
    } catch (error) {
      logger.error(`Erro ao verificar horário comercial: ${error.message}`);
      return true; // Em caso de erro, permite envio
    }
  }

  /**
   * Calcula próximo horário comercial válido
   */
  static async getNextBusinessHoursTime(
    companyId: number
  ): Promise<Date | null> {
    try {
      const config = await this.getBusinessHoursConfig(companyId);

      if (!config.enabled) {
        return null; // Sem restrição
      }

      const now = moment.tz(config.timezone);
      let nextTime = now.clone();

      // Se já está dentro do horário, retorna agora
      if (await this.isWithinBusinessHours(companyId)) {
        return nextTime.toDate();
      }

      // Avançar até próximo horário válido
      for (let i = 0; i < 7; i++) {
        nextTime.add(1, "day");
        const day = nextTime.day();

        if (config.daysOfWeek.includes(day)) {
          nextTime.hour(parseInt(config.startTime.split(":")[0]));
          nextTime.minute(parseInt(config.startTime.split(":")[1]));
          nextTime.second(0);
          return nextTime.toDate();
        }
      }

      return null;
    } catch (error) {
      logger.error(`Erro ao calcular próximo horário comercial: ${error.message}`);
      return null;
    }
  }
}

