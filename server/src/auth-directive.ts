import { getDirective, MapperKind, mapSchema } from '@graphql-tools/utils';
import { defaultFieldResolver, GraphQLError, type GraphQLSchema } from 'graphql';
import type { Role } from './auth.ts';
import type { Context } from './context.ts';

/**
 * Turns `@auth(requires: [...])` in schema.graphql into a real check: every
 * field that carries the directive gets its resolver wrapped, so the rule runs
 * before any upstream service is called.
 *
 * A denied field resolves to null and adds an entry to `errors`; the rest of the
 * query still succeeds. That is why protected fields are nullable in the schema.
 */
export function applyAuthDirective(schema: GraphQLSchema): GraphQLSchema {
  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig, fieldName, typeName) => {
      const auth = getDirective(schema, fieldConfig, 'auth')?.[0];
      if (!auth) {
        return fieldConfig;
      }

      const requires = auth.requires as Role[];
      const resolve = fieldConfig.resolve ?? defaultFieldResolver;

      return {
        ...fieldConfig,
        resolve(source, args, context: Context, info) {
          if (!context.viewer) {
            throw new GraphQLError(`Sign in to read ${typeName}.${fieldName}.`, {
              extensions: { code: 'UNAUTHENTICATED' },
            });
          }
          const roles = context.viewer.roles;
          if (!requires.some((role) => roles.includes(role))) {
            throw new GraphQLError(
              `${typeName}.${fieldName} requires one of these roles: ${requires.join(', ')}.`,
              { extensions: { code: 'FORBIDDEN', requires } },
            );
          }
          return resolve(source, args, context, info);
        },
      };
    },
  });
}
