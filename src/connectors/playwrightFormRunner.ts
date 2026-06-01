import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { env } from '../config/env.js';

export type FillAction = 'check' | 'click' | 'fill' | 'select' | 'uncheck';

export interface FormRunField {
  action: FillAction;
  selector: string;
  value?: string;
}

export interface FormRunInput {
  dryRun?: boolean;
  fields: FormRunField[];
  headless?: boolean;
  submitSelector?: string;
  url: string;
}

export interface FormRunResult {
  dryRun: boolean;
  filledCount: number;
  screenshotPath: string;
  submitted: boolean;
}

export const runFormPlan = async (input: FormRunInput): Promise<FormRunResult> => {
  const browser = await chromium.launch({ headless: input.headless ?? true });

  try {
    const page = await browser.newPage();
    await page.goto(input.url, { waitUntil: 'domcontentloaded' });

    for (const field of input.fields) {
      const locator = page.locator(field.selector).first();
      if (field.action === 'fill') {
        await locator.fill(field.value ?? '');
      } else if (field.action === 'select') {
        await locator.selectOption(field.value ?? '');
      } else if (field.action === 'check') {
        await locator.check();
      } else if (field.action === 'uncheck') {
        await locator.uncheck();
      } else if (field.action === 'click') {
        await locator.click();
      }
    }

    const shouldSubmit = Boolean(input.submitSelector && input.dryRun === false);
    if (shouldSubmit && input.submitSelector) {
      await page.locator(input.submitSelector).first().click();
    }

    await mkdir(env.screenshotDir, { recursive: true });
    const screenshotPath = path.resolve(env.screenshotDir, `form-run-${Date.now()}.png`);
    await page.screenshot({ fullPage: true, path: screenshotPath });

    return {
      dryRun: input.dryRun !== false,
      filledCount: input.fields.length,
      screenshotPath,
      submitted: shouldSubmit,
    };
  } finally {
    await browser.close();
  }
};
