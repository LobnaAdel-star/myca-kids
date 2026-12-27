import { defineQuery } from 'groq';

const IMAGE = `{ asset, crop, hotspot, "alt": coalesce(alt, null) }`;

const LINK_FIELDS = `label, href, "external": coalesce(external, false)`;

const LEAF_LINK = `{ ${LINK_FIELDS}, "triggerOnly": false, "children": null }`;

const branchLink = (children: string) =>
  `{ ${LINK_FIELDS}, "triggerOnly": coalesce(triggerOnly, false), "children": coalesce(children[]${children}, null) }`;

const LINK = branchLink(branchLink(LEAF_LINK));

export const SEO_FIELDS = `{
  "metaTitle": coalesce(metaTitle, null),
  "metaDescription": coalesce(metaDescription, null),
  "canonical": coalesce(canonical, null),
  "ogImage": ogImage${IMAGE},
  "noindex": coalesce(noindex, false),
  "keywords": coalesce(keywords, null)
}`;

export const IMAGE_REF = `{ "src": asset->url, "alt": coalesce(alt, ""), asset, crop, hotspot }`;

export const HERO = `{ breadcrumb, title, subtitle }`;

export const HEADING = `{ title, description }`;

export const ACCENT = `{ before, accent, after }`;

export const CTA = `{ label, href }`;

export const FEATURE = `{ "icon": icon${IMAGE_REF}, title, description }`;

const LANDING_CARD = `{ "icon": icon${IMAGE_REF}, title, description, iconKey }`;

const LANDING_TRAINER = `{ _id, name, role, bio, credentials, "photo": photo${IMAGE_REF} }`;

export const STAT = `{ value, label }`;

export const FAQ = `{ question, answer }`;

export const SEO_REF = `{
  "metaTitle": coalesce(metaTitle, null),
  "metaDescription": coalesce(metaDescription, null),
  "canonical": coalesce(canonical, null),
  "ogImage": ogImage${IMAGE_REF},
  "noindex": coalesce(noindex, false),
  "keywords": coalesce(keywords, null)
}`;

const FILE_ASSET = `{ "url": asset->url, "mimeType": asset->mimeType, "size": asset->size }`;

export const landingPageQuery = defineQuery(`*[_type == "landingPage" && slug.current == $slug && coalesce(language, "ar") == "ar" && coalesce(pageKind, "bootcamp") == $pageKind][0]{
  title,
  "slug": slug.current,
  bootcampSlug,
  "pageKind": coalesce(pageKind, "bootcamp"),
  "language": coalesce(language, "ar"),
  management,
  texts,
  "heroVideoUrl": coalesce(heroVideoUrl, null),
  "labVideoUrl": coalesce(labVideoUrl, null),
  "networkTexts": networkTexts[]{ key, value },
  "dataAnalysisTexts": dataAnalysisTexts[]{ key, value },
  "fiberTexts": fiberTexts[]{ key, value },
  "aiTexts": aiTexts[]{ key, value },
  "detailsPdf": detailsPdf${FILE_ASSET},
  "hiddenSections": sections[coalesce(hidden, false) == true]._type,
  "sections": sections[coalesce(hidden, false) == false] {
    _type,
    eyebrow,
    title,
    titleAccent,
    description,
    image${IMAGE_REF},
    primaryCta${CTA},
    secondaryCta${CTA},
    _type in ["statsLandingSection", "curriculumLandingSection", "faqLandingSection"] => {
      // The FAQ section's own subtitle: the design prints it under the heading, so the query has
      // to carry it or the copy she writes never reaches the page.
      "description": coalesce(description, null),
      items[] { value, label, number, title, description, topics, outcome, diagram, "icon": icon${IMAGE_REF}, flow, question, answer, chip },
      // The course record owns the duration; the plan copy can group its weeks differently.
      durationWeeks
    },
    _type == "heroLandingSection" => { titleAccent, caption, highlights, features[]${LANDING_CARD} },
    _type == "outcomesLandingSection" => { "points": items, diagram, diagramTitle, diagramSubtitle, diagramNote, diagramSteps[] { label, detail } },
    _type == "textLandingSection" => { features[]${LANDING_CARD}, "items": items[] { title, description, topics, outcome }, "images": images[]${IMAGE_REF}, layout, "scenes": scenes[] { title, description }, "vimeoUrl": coalesce(vimeoUrl, null) },
    _type == "toolsLandingSection" => { "features": items[] { "icon": icon${IMAGE_REF}, title, description, iconKey } },
    _type == "trainersLandingSection" => {
      "features": items[]${LANDING_CARD},
      note,
      "trainers": *[_type == "trainer" && _id in ^.trainers[]._ref && coalesce(verified, false) == true && coalesce(language, "ar") == "ar"] | order(order asc, name asc)${LANDING_TRAINER}
    },
    _type == "planLandingSection" => {
      titleAccent,
      phases[] { key, title, label },
      weeks[] { number, title, detailTitle, phase, description, topics, skill, "image": image${IMAGE_REF}, lectures[] { title, description } }
    },
    _type == "vrShowroomLandingSection" => {
      titleAccent,
      "vimeoUrl": coalesce(vimeoUrl, null),
      buttonLabel,
      previewHeading,
      "scenes": scenes[] { title, description, "images": images[]${IMAGE_REF} },
      "features": features[] { title, description, iconKey },
      accessTitle,
      "accessMethods": accessMethods[] { title, description },
      accessNote,
      eligibility
    },
    _type == "labLandingSection" => {
      "items": items[] { title, description, topics },
      note,
      chips,
      titleAccent,
      buttonLabel,
      "images": images[]${IMAGE_REF},
      "vimeoUrl": coalesce(vimeoUrl, null),
      "gallery": gallery[] { title, "image": image${IMAGE_REF} },
      "backdrop": backdrop${IMAGE_REF},
      hotspots[] { label, title, body },
      stats,
      "scenario": scenario { heading, eyebrow, title, subtitle, "image": image${IMAGE_REF}, "previewImage": previewImage${IMAGE_REF} }
    },
    _type == "pricingLandingSection" => { points, note, paymentNote, "badgeIcon": badgeIcon${IMAGE_REF} },
    _type == "audienceLandingSection" => { "features": roles[]${LANDING_CARD}, prerequisites },
    _type == "projectsLandingSection" => { "projects": items[] { tag, title, description } },
    _type == "richTextLandingSection" => { body },
    _type == "videoLandingSection" => { "video": video${FILE_ASSET}, "vimeoUrl": coalesce(vimeoUrl, null), "poster": poster${IMAGE_REF}, "featureInHero": coalesce(featureInHero, false) },
    _type == "documentLandingSection" => { "documents": items[] { title, description, "file": file${FILE_ASSET} } },
    _type == "galleryLandingSection" => { "images": images[]${IMAGE_REF} }
  },
  "seo": seo${SEO_REF}
}`);

export const partnersQuery = defineQuery(`*[_type == "partner"] | order(order asc){
  name,
  "logo": logo${IMAGE_REF},
  "countries": coalesce(countries, [])
}`);

export const siteSettingsQuery = defineQuery(`*[_type == "siteSettings"][0]{
  "brandName": coalesce(brandName, null),
  "logo": logo${IMAGE},
  "contact": coalesce(contact, null),
  "social": coalesce(social[]{ platform, url }, null),
  "whatsappNumber": coalesce(whatsappNumber, null),
  "copyright": coalesce(copyright, null),
  "organization": coalesce(organization, null)
}`);

export const seoDefaultsQuery = defineQuery(`*[_type == "seoDefaults"][0]{
  "titleTemplate": coalesce(titleTemplate, null),
  "defaultTitle": coalesce(defaultTitle, null),
  "defaultDescription": coalesce(defaultDescription, null),
  "ogImage": ogImage${IMAGE},
  "searchConsoleVerification": coalesce(searchConsoleVerification, null)
}`);

export const navigationQuery = defineQuery(`*[_type == "navigation"][0]{
  "header": coalesce(header[]${LINK}, null),
  "footerLegal": coalesce(footerLegal[]${LINK}, null),
  "footerColumns": coalesce(footerColumns[]{ title, "links": links[]${LINK} }, null)
}`);

export const legalPageQuery = defineQuery(`*[_type == "legalPage" && slug == $slug][0]{
  title,
  "intro": coalesce(intro, null),
  body,
  "updatedAt": coalesce(updatedAt, null),
  "seo": seo${SEO_FIELDS}
}`);
