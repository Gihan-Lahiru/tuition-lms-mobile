import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export interface BrandingConfig {
  appName: string;
  shortName: string;
  description: string;
  version: string;
  updatedAt: string;
  pwaAppId: string;
  logoUrl: string;
  faviconUrl: string;
  icon192Url: string;
  icon512Url: string;
  iconMaskable192Url: string;
  iconMaskable512Url: string;
  iosNotice: string;
}

@Injectable()
export class BrandingService {
  private readonly logger = new Logger(BrandingService.name);
  private readonly dataDir = path.resolve(__dirname, '../../data');
  private readonly configFile = path.join(this.dataDir, 'branding.json');

  constructor() {
    this.ensureDataFile();
  }

  private ensureDataFile(): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }

    if (!fs.existsSync(this.configFile)) {
      const defaultState: BrandingConfig = {
        appName: 'MW Learn - Tuition Platform',
        shortName: 'MW Learn',
        description: 'Mobile-first Tuition Learning Management System for Past Papers, Timed Quizzes, Assignments, Attendance and Term Marks.',
        version: `${Date.now()}`,
        updatedAt: new Date().toISOString(),
        pwaAppId: '/lms/',
        logoUrl: '/lms/icons/logo.png',
        faviconUrl: '/lms/icons/favicon.png',
        icon192Url: '/lms/icons/icon-192.png',
        icon512Url: '/lms/icons/icon-512.png',
        iconMaskable192Url: '/lms/icons/icon-maskable-192.png',
        iconMaskable512Url: '/lms/icons/icon-maskable-512.png',
        iosNotice: 'On iOS (iPhone/iPad), existing Home Screen icons require removing the shortcut and tapping "Add to Home Screen" again to update.',
      };
      fs.writeFileSync(this.configFile, JSON.stringify(defaultState, null, 2), 'utf-8');
    }
  }

  public getBranding(): BrandingConfig {
    this.ensureDataFile();
    try {
      const content = fs.readFileSync(this.configFile, 'utf-8');
      const data: BrandingConfig = JSON.parse(content);
      const v = data.version || `${Date.now()}`;
      return {
        ...data,
        logoUrl: `/lms/icons/logo.png?v=${v}`,
        faviconUrl: `/lms/icons/favicon.png?v=${v}`,
        icon192Url: `/lms/icons/icon-192.png?v=${v}`,
        icon512Url: `/lms/icons/icon-512.png?v=${v}`,
        iconMaskable192Url: `/lms/icons/icon-maskable-192.png?v=${v}`,
        iconMaskable512Url: `/lms/icons/icon-maskable-512.png?v=${v}`,
      };
    } catch (err) {
      this.logger.error('Failed to read branding config:', err);
      return {
        appName: 'MW Learn - Tuition Platform',
        shortName: 'MW Learn',
        description: 'Mobile-first Tuition Learning Management System',
        version: `${Date.now()}`,
        updatedAt: new Date().toISOString(),
        pwaAppId: '/lms/',
        logoUrl: `/lms/icons/logo.png?v=${Date.now()}`,
        faviconUrl: `/lms/icons/favicon.png?v=${Date.now()}`,
        icon192Url: `/lms/icons/icon-192.png?v=${Date.now()}`,
        icon512Url: `/lms/icons/icon-512.png?v=${Date.now()}`,
        iconMaskable192Url: `/lms/icons/icon-maskable-192.png?v=${Date.now()}`,
        iconMaskable512Url: `/lms/icons/icon-maskable-512.png?v=${Date.now()}`,
        iosNotice: 'On iOS (iPhone/iPad), existing Home Screen icons require removing the shortcut and tapping "Add to Home Screen" again to update.',
      };
    }
  }

  public getDynamicManifest(): Record<string, any> {
    const branding = this.getBranding();
    const v = branding.version;

    return {
      id: branding.pwaAppId || '/lms/',
      name: branding.appName,
      short_name: branding.shortName,
      description: branding.description,
      start_url: '/lms/dashboard',
      scope: '/lms/',
      display: 'standalone',
      orientation: 'portrait-primary',
      background_color: '#030712',
      theme_color: '#1d4ed8',
      categories: ['education', 'productivity'],
      icons: [
        {
          src: `/lms/icons/icon-192.png?v=${v}`,
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: `/lms/icons/icon-512.png?v=${v}`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: `/lms/icons/icon-maskable-192.png?v=${v}`,
          sizes: '192x192',
          type: 'image/png',
          purpose: 'maskable',
        },
        {
          src: `/lms/icons/icon-maskable-512.png?v=${v}`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
        {
          src: `/lms/icons/logo.png?v=${v}`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
      ],
    };
  }

  public async updateLogo(
    fileBuffer: Buffer,
    appName?: string,
    shortName?: string,
  ): Promise<BrandingConfig> {
    const timestamp = Date.now().toString();
    const tempFilePath = path.join(this.dataDir, `upload_${timestamp}.png`);
    fs.writeFileSync(tempFilePath, fileBuffer);

    // Resolve target directories for icons across project
    const rootDir = path.resolve(__dirname, '../../../..'); // Tution Project root
    const lmsPublicIcons = path.join(rootDir, 'LMS/frontend/public/icons');
    const lmsDistIcons = path.join(rootDir, 'LMS/frontend/dist/icons');
    const websiteLmsIcons = path.join(rootDir, 'tutionproject_frontend/public/lms/icons');
    const websitePublicIcons = path.join(rootDir, 'tutionproject_frontend/public/icons');

    const targetDirs = [lmsPublicIcons, websiteLmsIcons];
    if (fs.existsSync(path.join(rootDir, 'LMS/frontend/dist'))) {
      targetDirs.push(lmsDistIcons);
    }
    if (fs.existsSync(websitePublicIcons)) {
      targetDirs.push(websitePublicIcons);
    }

    // Run Python Pillow generator to produce all icon sizes
    const scriptPath = path.resolve(__dirname, '../../scripts/generate_pwa_icons.py');
    try {
      await execFileAsync('python', [scriptPath, tempFilePath, ...targetDirs]);
      this.logger.log(`Generated new PWA icons across ${targetDirs.length} target directories`);
    } catch (err) {
      this.logger.error('Failed to run icon generation script:', err);
      // Clean up temp
      if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
      throw new Error(`Failed to process and resize icons: ${err.message}`);
    }

    // Clean up temporary upload
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }

    // Read existing config and bump version
    const current = this.getBranding();
    const updated: BrandingConfig = {
      ...current,
      appName: appName || current.appName,
      shortName: shortName || current.shortName,
      version: timestamp,
      updatedAt: new Date().toISOString(),
      pwaAppId: '/lms/', // Always strictly preserve PWA Application ID
    };

    fs.writeFileSync(this.configFile, JSON.stringify(updated, null, 2), 'utf-8');

    // Update physical manifest.webmanifest files with versioned icon paths
    this.updatePhysicalManifests(updated);

    return this.getBranding();
  }

  private updatePhysicalManifests(config: BrandingConfig): void {
    const rootDir = path.resolve(__dirname, '../../../..');
    const manifestPaths = [
      path.join(rootDir, 'LMS/frontend/public/manifest.webmanifest'),
      path.join(rootDir, 'LMS/frontend/dist/manifest.webmanifest'),
      path.join(rootDir, 'tutionproject_frontend/public/lms/manifest.webmanifest'),
      path.join(rootDir, 'tutionproject_frontend/dist/lms/manifest.webmanifest'),
    ];

    const manifestData = {
      id: '/lms/',
      name: config.appName,
      short_name: config.shortName,
      description: config.description,
      start_url: '/lms/dashboard',
      scope: '/lms/',
      display: 'standalone',
      orientation: 'portrait-primary',
      background_color: '#030712',
      theme_color: '#1d4ed8',
      categories: ['education', 'productivity'],
      icons: [
        {
          src: `/lms/icons/icon-192.png?v=${config.version}`,
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: `/lms/icons/icon-512.png?v=${config.version}`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: `/lms/icons/icon-maskable-192.png?v=${config.version}`,
          sizes: '192x192',
          type: 'image/png',
          purpose: 'maskable',
        },
        {
          src: `/lms/icons/icon-maskable-512.png?v=${config.version}`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
        {
          src: `/lms/icons/logo.png?v=${config.version}`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
      ],
    };

    for (const p of manifestPaths) {
      try {
        if (fs.existsSync(path.dirname(p))) {
          fs.writeFileSync(p, JSON.stringify(manifestData, null, 2), 'utf-8');
          this.logger.log(`Updated manifest at: ${p}`);
        }
      } catch (err) {
        this.logger.warn(`Could not update manifest at ${p}:`, err.message);
      }
    }
  }
}
