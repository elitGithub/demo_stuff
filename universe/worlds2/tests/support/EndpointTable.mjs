import { HttpMethod } from '../../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../../src/http/enums/RouteBucket.mjs';

export class EndpointTable {
  static #Groups = Object.freeze({
    Core: 'core',
    Generator: 'generator',
    Campaign: 'campaign',
    Character: 'character',
    Brain: 'brain',
    SceneImage: 'scene image',
    Turn: 'turn',
    Memory: 'memory',
    Finding: 'finding',
    Lore: 'lore',
    WorldState: 'world state',
    Library: 'library',
    Builder: 'builder',
  });

  static #Routes = Object.freeze({
    Get: Object.freeze({ [HttpMethod.Get]: RouteBucket.Api }),
    GetExempt: Object.freeze({ [HttpMethod.Get]: RouteBucket.Exempt }),
    Post: Object.freeze({ [HttpMethod.Post]: RouteBucket.Api }),
    PostLlm: Object.freeze({ [HttpMethod.Post]: RouteBucket.Llm }),
    Patch: Object.freeze({ [HttpMethod.Patch]: RouteBucket.Api }),
    Delete: Object.freeze({ [HttpMethod.Delete]: RouteBucket.Api }),
    GetPost: Object.freeze({ [HttpMethod.Get]: RouteBucket.Api, [HttpMethod.Post]: RouteBucket.Api }),
    GetPostLlm: Object.freeze({ [HttpMethod.Get]: RouteBucket.Api, [HttpMethod.Post]: RouteBucket.Llm }),
    GetPut: Object.freeze({ [HttpMethod.Get]: RouteBucket.Api, [HttpMethod.Put]: RouteBucket.Api }),
    PatchDelete: Object.freeze({ [HttpMethod.Patch]: RouteBucket.Api, [HttpMethod.Delete]: RouteBucket.Api }),
    PutDelete: Object.freeze({ [HttpMethod.Put]: RouteBucket.Api, [HttpMethod.Delete]: RouteBucket.Api }),
    GetPatchDelete: Object.freeze({
      [HttpMethod.Get]: RouteBucket.Api,
      [HttpMethod.Patch]: RouteBucket.Api,
      [HttpMethod.Delete]: RouteBucket.Api,
    }),
    GetPutDelete: Object.freeze({
      [HttpMethod.Get]: RouteBucket.Api,
      [HttpMethod.Put]: RouteBucket.Api,
      [HttpMethod.Delete]: RouteBucket.Api,
    }),
  });

  static #SampleId = 'parity-sample-id';

  static #Answer = Object.freeze({
    Ok: Object.freeze({ status: HttpStatus.Ok, error: null }),
    Created: Object.freeze({ status: HttpStatus.Created, error: null }),
    NoDirectorModel: Object.freeze({ status: HttpStatus.BadRequest, error: 'Director model is not configured.' }),
    NoTitle: Object.freeze({ status: HttpStatus.BadRequest, error: 'title must be a non-empty string.' }),
    NoName: Object.freeze({ status: HttpStatus.BadRequest, error: 'name must be a string.' }),
    NoRole: Object.freeze({ status: HttpStatus.BadRequest, error: 'Unknown CharacterTemplateRole: undefined' }),
    NoCampaign: Object.freeze({
      status: HttpStatus.NotFound,
      error: `Campaign not found: ${EndpointTable.#SampleId}`,
    }),
    NoWorldTemplate: Object.freeze({
      status: HttpStatus.NotFound,
      error: `World template not found: ${EndpointTable.#SampleId}`,
    }),
    NoCharacterTemplate: Object.freeze({
      status: HttpStatus.NotFound,
      error: `Character template not found: ${EndpointTable.#SampleId}`,
    }),
    NoDraft: Object.freeze({
      status: HttpStatus.NotFound,
      error: `Builder draft not found: ${EndpointTable.#SampleId}`,
    }),
  });

  static #Answers = Object.freeze({
    GetOk: Object.freeze({ [HttpMethod.Get]: EndpointTable.#Answer.Ok }),
    PostOk: Object.freeze({ [HttpMethod.Post]: EndpointTable.#Answer.Ok }),
    GetPutOk: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.Ok,
      [HttpMethod.Put]: EndpointTable.#Answer.Ok,
    }),
    PostNoDirectorModel: Object.freeze({ [HttpMethod.Post]: EndpointTable.#Answer.NoDirectorModel }),
    PostNoTitle: Object.freeze({ [HttpMethod.Post]: EndpointTable.#Answer.NoTitle }),
    GetOkPostNoTitle: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.Ok,
      [HttpMethod.Post]: EndpointTable.#Answer.NoTitle,
    }),
    GetOkPostNoName: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.Ok,
      [HttpMethod.Post]: EndpointTable.#Answer.NoName,
    }),
    GetOkPostNoRole: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.Ok,
      [HttpMethod.Post]: EndpointTable.#Answer.NoRole,
    }),
    GetOkPostCreated: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.Ok,
      [HttpMethod.Post]: EndpointTable.#Answer.Created,
    }),
    GetNoCampaign: Object.freeze({ [HttpMethod.Get]: EndpointTable.#Answer.NoCampaign }),
    PostNoCampaign: Object.freeze({ [HttpMethod.Post]: EndpointTable.#Answer.NoCampaign }),
    PatchNoCampaign: Object.freeze({ [HttpMethod.Patch]: EndpointTable.#Answer.NoCampaign }),
    DeleteNoCampaign: Object.freeze({ [HttpMethod.Delete]: EndpointTable.#Answer.NoCampaign }),
    GetPostNoCampaign: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.NoCampaign,
      [HttpMethod.Post]: EndpointTable.#Answer.NoCampaign,
    }),
    GetPutNoCampaign: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.NoCampaign,
      [HttpMethod.Put]: EndpointTable.#Answer.NoCampaign,
    }),
    PatchDeleteNoCampaign: Object.freeze({
      [HttpMethod.Patch]: EndpointTable.#Answer.NoCampaign,
      [HttpMethod.Delete]: EndpointTable.#Answer.NoCampaign,
    }),
    PutDeleteNoCampaign: Object.freeze({
      [HttpMethod.Put]: EndpointTable.#Answer.NoCampaign,
      [HttpMethod.Delete]: EndpointTable.#Answer.NoCampaign,
    }),
    GetPatchDeleteNoCampaign: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.NoCampaign,
      [HttpMethod.Patch]: EndpointTable.#Answer.NoCampaign,
      [HttpMethod.Delete]: EndpointTable.#Answer.NoCampaign,
    }),
    GetPutDeleteNoCampaign: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.NoCampaign,
      [HttpMethod.Put]: EndpointTable.#Answer.NoCampaign,
      [HttpMethod.Delete]: EndpointTable.#Answer.NoCampaign,
    }),
    PostNoWorldTemplate: Object.freeze({ [HttpMethod.Post]: EndpointTable.#Answer.NoWorldTemplate }),
    GetPatchDeleteNoWorldTemplate: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.NoWorldTemplate,
      [HttpMethod.Patch]: EndpointTable.#Answer.NoWorldTemplate,
      [HttpMethod.Delete]: EndpointTable.#Answer.NoWorldTemplate,
    }),
    PostNoCharacterTemplate: Object.freeze({ [HttpMethod.Post]: EndpointTable.#Answer.NoCharacterTemplate }),
    GetPatchDeleteNoCharacterTemplate: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.NoCharacterTemplate,
      [HttpMethod.Patch]: EndpointTable.#Answer.NoCharacterTemplate,
      [HttpMethod.Delete]: EndpointTable.#Answer.NoCharacterTemplate,
    }),
    GetPutDeleteNoCharacterTemplate: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.NoCharacterTemplate,
      [HttpMethod.Put]: EndpointTable.#Answer.NoCharacterTemplate,
      [HttpMethod.Delete]: EndpointTable.#Answer.NoCharacterTemplate,
    }),
    PostNoDraft: Object.freeze({ [HttpMethod.Post]: EndpointTable.#Answer.NoDraft }),
    GetPatchDeleteNoDraft: Object.freeze({
      [HttpMethod.Get]: EndpointTable.#Answer.NoDraft,
      [HttpMethod.Patch]: EndpointTable.#Answer.NoDraft,
      [HttpMethod.Delete]: EndpointTable.#Answer.NoDraft,
    }),
  });

  static #ParameterPattern = /:[A-Za-z]+/g;

  static #ParameterPrefix = ':';

  static #Separator = '/';

  static #EmptyText = '';

  static Rows = Object.freeze(
    [
      [EndpointTable.#Groups.Core, '/api/health', EndpointTable.#Routes.Get, EndpointTable.#Answers.GetOk],
      [EndpointTable.#Groups.Core, '/api/settings', EndpointTable.#Routes.GetPut, EndpointTable.#Answers.GetPutOk],
      [EndpointTable.#Groups.Core, '/api/protocol/defaults', EndpointTable.#Routes.Get, EndpointTable.#Answers.GetOk],
      [
        EndpointTable.#Groups.Core,
        '/api/protocol/world-defaults',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetOk,
      ],
      [EndpointTable.#Groups.Core, '/api/models', EndpointTable.#Routes.Get, EndpointTable.#Answers.GetOk],
      [EndpointTable.#Groups.Core, '/api/models/refresh', EndpointTable.#Routes.Post, EndpointTable.#Answers.PostOk],
      [EndpointTable.#Groups.Core, '/api/sync/save', EndpointTable.#Routes.Post, EndpointTable.#Answers.PostOk],

      [
        EndpointTable.#Groups.Generator,
        '/api/generator/scenario',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoDirectorModel,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/generator/player',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoDirectorModel,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/generator/character',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoDirectorModel,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/generator/character-field',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoDirectorModel,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/generator/encounter-config',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoDirectorModel,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/generator/glossary',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoDirectorModel,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/generator/opening',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoDirectorModel,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/campaigns/:campaignId/generator/encounter-config',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/campaigns/:campaignId/generator/glossary',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Generator,
        '/api/campaigns/:campaignId/generator/encounter-npcs',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],

      [
        EndpointTable.#Groups.Campaign,
        '/api/campaigns',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetOkPostNoTitle,
      ],
      [
        EndpointTable.#Groups.Campaign,
        '/api/campaigns/from-wizard',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoTitle,
      ],
      [
        EndpointTable.#Groups.Campaign,
        '/api/campaigns/:campaignId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.Campaign,
        '/api/campaigns/:campaignId/bookkeeping',
        EndpointTable.#Routes.GetExempt,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Campaign,
        '/api/campaigns/:campaignId/protocol',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Campaign,
        '/api/campaigns/:campaignId/save-as-world-template',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],

      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetPostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId',
        EndpointTable.#Routes.GetPatchDelete,
        EndpointTable.#Answers.GetPatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/entries',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetPostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/entries/:entryId',
        EndpointTable.#Routes.Patch,
        EndpointTable.#Answers.PatchNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/entries/:entryId/history',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/entries/:entryId/retire',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/entries/:entryId/restore',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/entries/:entryId/keep',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/avatar',
        EndpointTable.#Routes.GetPutDelete,
        EndpointTable.#Answers.GetPutDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/avatar/generate',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Character,
        '/api/campaigns/:campaignId/characters/:characterId/save-to-library',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],

      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain/characters',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain/characters/:characterId/summaries',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain/proposals',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain/proposals/accept-all',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain/proposals/:proposalId/accept',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain/proposals/:proposalId/drop',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain/review',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Brain,
        '/api/campaigns/:campaignId/brain/rounds',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],

      [
        EndpointTable.#Groups.SceneImage,
        '/api/campaigns/:campaignId/scene-images',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetPostNoCampaign,
      ],
      [
        EndpointTable.#Groups.SceneImage,
        '/api/campaigns/:campaignId/scene-images/draft',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.SceneImage,
        '/api/campaigns/:campaignId/scene-images/render',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.SceneImage,
        '/api/campaigns/:campaignId/scene-images/:imageId',
        EndpointTable.#Routes.PutDelete,
        EndpointTable.#Answers.PutDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.SceneImage,
        '/api/campaigns/:campaignId/scene-images/:imageId/file',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],

      [
        EndpointTable.#Groups.Turn,
        '/api/campaigns/:campaignId/turns',
        EndpointTable.#Routes.GetPostLlm,
        EndpointTable.#Answers.GetPostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Turn,
        '/api/campaigns/:campaignId/turns/preview',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Turn,
        '/api/campaigns/:campaignId/turns/regenerate',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Turn,
        '/api/campaigns/:campaignId/turns/latest/beats/:beatId/regenerate',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Turn,
        '/api/campaigns/:campaignId/turns/last',
        EndpointTable.#Routes.Delete,
        EndpointTable.#Answers.DeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.Turn,
        '/api/campaigns/:campaignId/turns/:turnId',
        EndpointTable.#Routes.Patch,
        EndpointTable.#Answers.PatchNoCampaign,
      ],
      [
        EndpointTable.#Groups.Turn,
        '/api/campaigns/:campaignId/flashback/start',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Turn,
        '/api/campaigns/:campaignId/flashback/end',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],

      [
        EndpointTable.#Groups.Memory,
        '/api/campaigns/:campaignId/memory',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Memory,
        '/api/campaigns/:campaignId/memory/update',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Memory,
        '/api/campaigns/:campaignId/memory/book-pass',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Memory,
        '/api/campaigns/:campaignId/memory/tell',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Memory,
        '/api/campaigns/:campaignId/memory/muse',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Memory,
        '/api/campaigns/:campaignId/book/conceal',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Memory,
        '/api/campaigns/:campaignId/muse/replies',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],

      [
        EndpointTable.#Groups.Finding,
        '/api/campaigns/:campaignId/findings',
        EndpointTable.#Routes.Get,
        EndpointTable.#Answers.GetNoCampaign,
      ],
      [
        EndpointTable.#Groups.Finding,
        '/api/campaigns/:campaignId/findings/dismiss-all',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Finding,
        '/api/campaigns/:campaignId/findings/:findingId/resolve',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],

      [
        EndpointTable.#Groups.Lore,
        '/api/campaigns/:campaignId/glossary',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetPostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Lore,
        '/api/campaigns/:campaignId/glossary/:entryId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.Lore,
        '/api/campaigns/:campaignId/hooks',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetPostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Lore,
        '/api/campaigns/:campaignId/hooks/:hookId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.Lore,
        '/api/campaigns/:campaignId/encounter-npcs',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetPostNoCampaign,
      ],
      [
        EndpointTable.#Groups.Lore,
        '/api/campaigns/:campaignId/encounter-npcs/:npcId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],

      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/items',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetPostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/items/:itemId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/relationships',
        EndpointTable.#Routes.GetPut,
        EndpointTable.#Answers.GetPutNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/relationships/:relationshipId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/relationships/:relationshipId/facets',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/relationships/:relationshipId/facets/:facetId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/relationships/:relationshipId/milestones',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/relationships/:relationshipId/milestones/:milestoneId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/pacts',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/pacts/:pactId',
        EndpointTable.#Routes.PatchDelete,
        EndpointTable.#Answers.PatchDeleteNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/world-state/migrate/preview',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/world-state/restructure-relationships/preview',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/world-state/migrate/apply',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/world-state/migrate/dismiss',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/world-state/restructure-relationships/apply',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],
      [
        EndpointTable.#Groups.WorldState,
        '/api/campaigns/:campaignId/world-state/restructure-relationships/dismiss',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCampaign,
      ],

      [
        EndpointTable.#Groups.Library,
        '/api/library/world-templates',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetOkPostNoName,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/world-templates/restore-starters',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostOk,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/world-templates/:templateId',
        EndpointTable.#Routes.GetPatchDelete,
        EndpointTable.#Answers.GetPatchDeleteNoWorldTemplate,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/world-templates/:templateId/duplicate',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoWorldTemplate,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/world-templates/:templateId/preview',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoWorldTemplate,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/characters',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetOkPostNoRole,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/characters/:templateId',
        EndpointTable.#Routes.GetPatchDelete,
        EndpointTable.#Answers.GetPatchDeleteNoCharacterTemplate,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/characters/:templateId/duplicate',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoCharacterTemplate,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/characters/:templateId/avatar',
        EndpointTable.#Routes.GetPutDelete,
        EndpointTable.#Answers.GetPutDeleteNoCharacterTemplate,
      ],
      [
        EndpointTable.#Groups.Library,
        '/api/library/characters/:templateId/avatar/generate',
        EndpointTable.#Routes.PostLlm,
        EndpointTable.#Answers.PostNoCharacterTemplate,
      ],

      [
        EndpointTable.#Groups.Builder,
        '/api/builder/drafts',
        EndpointTable.#Routes.GetPost,
        EndpointTable.#Answers.GetOkPostCreated,
      ],
      [
        EndpointTable.#Groups.Builder,
        '/api/builder/drafts/:draftId',
        EndpointTable.#Routes.GetPatchDelete,
        EndpointTable.#Answers.GetPatchDeleteNoDraft,
      ],
      [
        EndpointTable.#Groups.Builder,
        '/api/builder/drafts/:draftId/duplicate',
        EndpointTable.#Routes.Post,
        EndpointTable.#Answers.PostNoDraft,
      ],
    ].map(
      /**
       * @param {[string, string, Readonly<Record<string, string>>, Readonly<Record<string, object>>]} definition
       * @returns {Readonly<{group: string, path: string, routes: Readonly<Record<string, string>>, answers: Readonly<Record<string, {status: number, error: string | null}>>}>}
       */
      ([group, path, routes, answers]) => Object.freeze({ group, path, routes, answers }),
    ),
  );

  static UnknownPaths = Object.freeze([
    '/api/nope',
    '/api/generator/unknown',
    '/api/campaigns/:campaignId/generator/unknown',
    '/api/campaigns/:campaignId/memory/unknown',
    '/api/campaigns/:campaignId/characters/:characterId/entries/:entryId/unknown',
    '/api/campaigns/:campaignId/world-state/migrate/unknown',
    '/api/campaigns/:campaignId/world-state/restructure-relationships/unknown',
    '/api/library/world-templates/:templateId/unknown',
  ]);

  /**
   * @param {string} path
   * @returns {string}
   */
  static samplePath(path) {
    return path.replace(EndpointTable.#ParameterPattern, EndpointTable.#SampleId);
  }

  /**
   * @param {string} path
   * @returns {Array<string>}
   */
  static emptiedPaths(path) {
    const segments = path.split(EndpointTable.#Separator);
    return segments.flatMap(
      /**
       * @param {string} segment
       * @param {number} emptiedIndex
       * @returns {Array<string>}
       */
      (segment, emptiedIndex) => {
        if (!segment.startsWith(EndpointTable.#ParameterPrefix)) {
          return [];
        }
        const emptied = segments.with(emptiedIndex, EndpointTable.#EmptyText);
        return [EndpointTable.samplePath(emptied.join(EndpointTable.#Separator))];
      },
    );
  }
}
