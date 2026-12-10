export function generateJobPostingSchema({
  title, description, datePosted, validThrough, employmentType, hiringOrganization, jobLocation,
  directApply, identifier, url, image,
}: {
  title: string; description: string; datePosted?: string; validThrough?: string | null;
  employmentType?: string | null; hiringOrganization: { name: string };
  jobLocation: { addressLocality: string; addressCountry: string };
  directApply?: boolean; identifier: string; url: string; image?: string | null;
}) {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title, description, datePosted, validThrough,
    employmentType,
    hiringOrganization,
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: jobLocation.addressLocality,
        addressCountry: jobLocation.addressCountry,
      },
    },
    directApply: Boolean(directApply),
    identifier: { "@type": "PropertyValue", name: "Descubre RD", value: identifier },
    url,
  };
  if (image) schema.image = image;
  return schema;
}

export function generateBreadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
