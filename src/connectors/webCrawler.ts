import * as cheerio from 'cheerio';
import { chromium, type Page } from 'playwright';
import type { Element } from 'domhandler';

export interface WebLink {
  href: string;
  text: string;
}

export interface WebFormOption {
  label: string;
  value: string;
}

export interface WebFormField {
  id?: string;
  label?: string;
  name?: string;
  options: WebFormOption[];
  placeholder?: string;
  required: boolean;
  selectorHint: string;
  tag: 'input' | 'select' | 'textarea';
  type?: string;
}

export interface WebForm {
  action?: string;
  fields: WebFormField[];
  method?: string;
  selectorHint: string;
}

export interface CrawledPage {
  forms: WebForm[];
  htmlSnippet: string;
  links: WebLink[];
  metaDescription: string;
  text: string;
  title: string;
  url: string;
}

const compactText = (value: string): string => value.replace(/\s+/g, ' ').trim();

const attr = (element: cheerio.Cheerio<Element>, name: string): string | undefined => {
  const value = element.attr(name);
  return value ? value.trim() : undefined;
};

const cssAttr = (name: string, value: string): string => `[${name}="${value.replaceAll('"', '\\"')}"]`;

const fieldSelector = (element: cheerio.Cheerio<Element>, tag: string): string => {
  const id = attr(element, 'id');
  if (id) {
    return `#${id.replaceAll(':', '\\:')}`;
  }

  const name = attr(element, 'name');
  if (name) {
    return `${tag}${cssAttr('name', name)}`;
  }

  const placeholder = attr(element, 'placeholder');
  if (placeholder) {
    return `${tag}${cssAttr('placeholder', placeholder)}`;
  }

  return tag;
};

const labelForField = (
  $: cheerio.CheerioAPI,
  element: cheerio.Cheerio<Element>,
): string | undefined => {
  const id = attr(element, 'id');
  if (id) {
    const explicitLabel = compactText($(`label[for="${id.replaceAll('"', '\\"')}"]`).first().text());
    if (explicitLabel) {
      return explicitLabel;
    }
  }

  const wrappedLabel = compactText(element.closest('label').text());
  if (wrappedLabel) {
    return wrappedLabel;
  }

  const ariaLabel = attr(element, 'aria-label');
  if (ariaLabel) {
    return ariaLabel;
  }

  return undefined;
};

const readOptions = (
  $: cheerio.CheerioAPI,
  element: cheerio.Cheerio<Element>,
): WebFormOption[] => {
  if (!element.is('select')) {
    return [];
  }

  return element
    .find('option')
    .toArray()
    .map((option) => {
      const optionNode = $(option);
      return {
        label: compactText(optionNode.text()),
        value: attr(optionNode, 'value') ?? compactText(optionNode.text()),
      };
    })
    .filter((option) => option.label || option.value);
};

const extractForms = ($: cheerio.CheerioAPI): WebForm[] =>
  $('form')
    .toArray()
    .map((form, formIndex) => {
      const formNode = $(form);
      const fields = formNode
        .find('input, select, textarea')
        .toArray()
        .map((field): WebFormField => {
          const fieldNode = $(field);
          const tag = field.tagName.toLowerCase() as 'input' | 'select' | 'textarea';
          return {
            id: attr(fieldNode, 'id'),
            label: labelForField($, fieldNode),
            name: attr(fieldNode, 'name'),
            options: readOptions($, fieldNode),
            placeholder: attr(fieldNode, 'placeholder'),
            required: fieldNode.is('[required], [aria-required="true"]'),
            selectorHint: fieldSelector(fieldNode, tag),
            tag,
            type: attr(fieldNode, 'type'),
          };
        })
        .filter((field) => field.type !== 'hidden' && field.type !== 'submit' && field.type !== 'button');

      return {
        action: attr(formNode, 'action'),
        fields,
        method: attr(formNode, 'method'),
        selectorHint: `form:nth-of-type(${formIndex + 1})`,
      };
    })
    .filter((form) => form.fields.length > 0);

const extractLinks = ($: cheerio.CheerioAPI, url: string): WebLink[] =>
  $('a[href]')
    .toArray()
    .slice(0, 80)
    .map((link) => {
      const linkNode = $(link);
      const href = attr(linkNode, 'href') ?? '';
      const resolved = href ? new URL(href, url).toString() : '';
      return {
        href: resolved,
        text: compactText(linkNode.text()).slice(0, 160),
      };
    })
    .filter((link) => link.href);

const extractPageData = (html: string, url: string): CrawledPage => {
  const $ = cheerio.load(html);

  $('script, style, noscript, svg').remove();

  const title = compactText($('title').first().text());
  const metaDescription = attr($('meta[name="description"]').first(), 'content') ?? '';
  const text = compactText($('body').text()).slice(0, 180_000);

  return {
    forms: extractForms($),
    htmlSnippet: html.slice(0, 30_000),
    links: extractLinks($, url),
    metaDescription,
    text,
    title,
    url,
  };
};

export const crawlWebPage = async (url: string): Promise<CrawledPage> => {
  let browser;
  let page: Page | undefined;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
    });

    page = await browser.newPage();

    await page.setExtraHTTPHeaders({
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Connection': 'keep-alive',
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
      'Sec-Ch-Ua-Mobile': '?0',
      'Sec-Ch-Ua-Platform': '"macOS"',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-User': '?1',
      'Upgrade-Insecure-Requests': '1',
    });

    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto(url, {
      waitUntil: 'networkidle',
      timeout: 60000,
    });

    await page.waitForTimeout(3000);

    await page.evaluate(() => {
      window.scrollBy(0, window.innerHeight);
    });

    await page.waitForTimeout(2000);

    const html = await page.content();

    console.log(`Crawled page: ${url}, content length: ${html.length}`);

    return extractPageData(html, url);
  } catch (error) {
    console.error('Playwright crawl failed, falling back to fetch:', error);

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    return extractPageData(html, url);
  } finally {
    if (page) {
      await page.close();
    }
    if (browser) {
      await browser.close();
    }
  }
};