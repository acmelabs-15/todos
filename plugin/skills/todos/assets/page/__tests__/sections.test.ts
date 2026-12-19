import { expect, test } from "bun:test";

import { siteOf } from "../sections";

test.each([
  ["https://www.example.com/raised-beds?x=1", "example.com"],
  ["https://shop.example.com", "shop.example.com"],
  ["not an address", ""],
])("the link %p shows its site as %p", (url, site) => expect(siteOf(url)).toBe(site));
