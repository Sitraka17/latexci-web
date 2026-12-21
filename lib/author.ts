/**
 * Who makes latexci. The @id is the Person node of sitraka.lu, so search
 * engines attach these pages to the same person instead of a second one.
 */
export const AUTHOR_NAME = "Sitraka Forler";
export const AUTHOR_ID = "https://sitraka.lu/#person";

export const personSchema = {
  "@type": "Person",
  "@id": AUTHOR_ID,
  name: AUTHOR_NAME,
  url: "https://sitraka.lu/about/",
  jobTitle: "Systems Architect",
  sameAs: [
    "https://sitraka.lu/",
    "https://www.linkedin.com/in/sitraka-matthieu-forler/",
    "https://github.com/Sitraka17",
    "https://medium.com/@sitrakaforler",
    "https://scholar.google.com/citations?user=OLiHYHIAAAAJ",
  ],
};
