import type { MetadataRoute } from 'next'

const BASE_URL = 'https://tools.orque.co'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${BASE_URL}/fr`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr`,
          en: `${BASE_URL}/en`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/nitrox`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/nitrox`,
          en: `${BASE_URL}/en/nitrox`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/convertisseur`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/convertisseur`,
          en: `${BASE_URL}/en/convertisseur`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/consommation`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/consommation`,
          en: `${BASE_URL}/en/consommation`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/gas-blender`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/gas-blender`,
          en: `${BASE_URL}/en/gas-blender`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/etiquette-nitrox`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/etiquette-nitrox`,
          en: `${BASE_URL}/en/etiquette-nitrox`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/saturation-azote`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/saturation-azote`,
          en: `${BASE_URL}/en/saturation-azote`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/mod`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/mod`,
          en: `${BASE_URL}/en/mod`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/ppo2`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/ppo2`,
          en: `${BASE_URL}/en/ppo2`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/ead`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/ead`,
          en: `${BASE_URL}/en/ead`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/best-mix`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/best-mix`,
          en: `${BASE_URL}/en/best-mix`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/lestage`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/lestage`,
          en: `${BASE_URL}/en/lestage`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/cns`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/cns`,
          en: `${BASE_URL}/en/cns`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/cns-intervalle`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/cns-intervalle`,
          en: `${BASE_URL}/en/cns-intervalle`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/cns-reduction`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/cns-reduction`,
          en: `${BASE_URL}/en/cns-reduction`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/otu`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/otu`,
          en: `${BASE_URL}/en/otu`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/plongee-altitude`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/plongee-altitude`,
          en: `${BASE_URL}/en/plongee-altitude`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/end`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/end`,
          en: `${BASE_URL}/en/end`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/trimix-composition`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-composition`,
          en: `${BASE_URL}/en/trimix-composition`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/courants`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/courants`,
          en: `${BASE_URL}/en/courants`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/bilan-thermique`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/bilan-thermique`,
          en: `${BASE_URL}/en/bilan-thermique`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/compresseur`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/compresseur`,
          en: `${BASE_URL}/en/compresseur`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/planif`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/planif`,
          en: `${BASE_URL}/en/planif`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/trimix-pp`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-pp`,
          en: `${BASE_URL}/en/trimix-pp`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/trimix-stick`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-stick`,
          en: `${BASE_URL}/en/trimix-stick`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/trimix-stick-double`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-stick-double`,
          en: `${BASE_URL}/en/trimix-stick-double`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/trimix-masse`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-masse`,
          en: `${BASE_URL}/en/trimix-masse`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/scr-fio2`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/scr-fio2`,
          en: `${BASE_URL}/en/scr-fio2`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/scr-metabolique`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/scr-metabolique`,
          en: `${BASE_URL}/en/scr-metabolique`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/buse-sonique`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/buse-sonique`,
          en: `${BASE_URL}/en/buse-sonique`,
        },
      },
    },
    {
      url: `${BASE_URL}/fr/bailout`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/bailout`,
          en: `${BASE_URL}/en/bailout`,
        },
      },
    },
    {
      url: `${BASE_URL}/en`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr`,
          en: `${BASE_URL}/en`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/nitrox`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/nitrox`,
          en: `${BASE_URL}/en/nitrox`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/convertisseur`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/convertisseur`,
          en: `${BASE_URL}/en/convertisseur`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/consommation`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/consommation`,
          en: `${BASE_URL}/en/consommation`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/gas-blender`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/gas-blender`,
          en: `${BASE_URL}/en/gas-blender`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/etiquette-nitrox`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/etiquette-nitrox`,
          en: `${BASE_URL}/en/etiquette-nitrox`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/saturation-azote`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/saturation-azote`,
          en: `${BASE_URL}/en/saturation-azote`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/mod`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/mod`,
          en: `${BASE_URL}/en/mod`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/ppo2`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/ppo2`,
          en: `${BASE_URL}/en/ppo2`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/ead`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/ead`,
          en: `${BASE_URL}/en/ead`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/best-mix`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/best-mix`,
          en: `${BASE_URL}/en/best-mix`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/lestage`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/lestage`,
          en: `${BASE_URL}/en/lestage`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/cns`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/cns`,
          en: `${BASE_URL}/en/cns`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/cns-intervalle`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/cns-intervalle`,
          en: `${BASE_URL}/en/cns-intervalle`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/cns-reduction`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/cns-reduction`,
          en: `${BASE_URL}/en/cns-reduction`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/otu`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/otu`,
          en: `${BASE_URL}/en/otu`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/plongee-altitude`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/plongee-altitude`,
          en: `${BASE_URL}/en/plongee-altitude`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/end`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/end`,
          en: `${BASE_URL}/en/end`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/trimix-composition`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-composition`,
          en: `${BASE_URL}/en/trimix-composition`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/courants`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/courants`,
          en: `${BASE_URL}/en/courants`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/bilan-thermique`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/bilan-thermique`,
          en: `${BASE_URL}/en/bilan-thermique`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/compresseur`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/compresseur`,
          en: `${BASE_URL}/en/compresseur`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/planif`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/planif`,
          en: `${BASE_URL}/en/planif`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/trimix-pp`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-pp`,
          en: `${BASE_URL}/en/trimix-pp`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/trimix-stick`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-stick`,
          en: `${BASE_URL}/en/trimix-stick`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/trimix-stick-double`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-stick-double`,
          en: `${BASE_URL}/en/trimix-stick-double`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/trimix-masse`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/trimix-masse`,
          en: `${BASE_URL}/en/trimix-masse`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/scr-fio2`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/scr-fio2`,
          en: `${BASE_URL}/en/scr-fio2`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/scr-metabolique`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/scr-metabolique`,
          en: `${BASE_URL}/en/scr-metabolique`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/buse-sonique`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/buse-sonique`,
          en: `${BASE_URL}/en/buse-sonique`,
        },
      },
    },
    {
      url: `${BASE_URL}/en/bailout`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          fr: `${BASE_URL}/fr/bailout`,
          en: `${BASE_URL}/en/bailout`,
        },
      },
    },
  ]
}
