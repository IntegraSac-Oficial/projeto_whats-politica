/**
 * Factory para criar instâncias de providers de WhatsApp
 * Seleciona o provider baseado no campo 'provider' do modelo Whatsapp
 */

import { IWhatsAppProvider } from './interfaces/IWhatsAppProvider';
import { BaileysProvider } from './providers/BaileysProvider';
import { WhatsMeowProvider } from './providers/WhatsMeowProvider';
import { MetaAPIProvider } from './providers/MetaAPIProvider';
import Whatsapp from '../../models/Whatsapp';

export class WhatsAppServiceFactory {
  private static baileysProviderInstance: BaileysProvider | null = null;
  private static whatsMeowProviderInstance: WhatsMeowProvider | null = null;
  private static metaAPIProviderInstance: MetaAPIProvider | null = null;

  /**
   * Obtém o provider apropriado para uma instância WhatsApp
   * @param whatsapp Instância do modelo Whatsapp
   * @returns Provider implementando IWhatsAppProvider
   */
  static getProvider(whatsapp: Whatsapp): IWhatsAppProvider {
    const provider = whatsapp.provider || 'baileys';

    switch (provider.toLowerCase()) {
      case 'whatsmeow':
        // Singleton para WhatsMeowProvider
        if (!this.whatsMeowProviderInstance) {
          this.whatsMeowProviderInstance = new WhatsMeowProvider();
        }
        return this.whatsMeowProviderInstance;
      
      case 'meta':
      case 'metaapi':
      case 'cloudapi':
        // Singleton para MetaAPIProvider
        if (!this.metaAPIProviderInstance) {
          this.metaAPIProviderInstance = new MetaAPIProvider();
        }
        return this.metaAPIProviderInstance;
      
      case 'baileys':
      case 'stable':
      default:
        // Singleton para BaileysProvider
        if (!this.baileysProviderInstance) {
          this.baileysProviderInstance = new BaileysProvider();
        }
        return this.baileysProviderInstance;
    }
  }

  /**
   * Limpa as instâncias singleton (útil para testes)
   */
  static clearInstances(): void {
    this.baileysProviderInstance = null;
    this.whatsMeowProviderInstance = null;
    this.metaAPIProviderInstance = null;
  }
  
  /**
   * Obtém instância Meta diretamente (útil para webhooks)
   */
  static getMetaProvider(): MetaAPIProvider {
    if (!this.metaAPIProviderInstance) {
      this.metaAPIProviderInstance = new MetaAPIProvider();
    }
    return this.metaAPIProviderInstance;
  }
}

