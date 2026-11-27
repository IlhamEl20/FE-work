import { type NavGroup, type NavMainItem, sidebarItems } from "./sidebar-items";

type PermissionCheck = (permissions?: readonly string[]) => boolean;

interface RouteMatch {
  url: string;
  requiredPermissions?: readonly string[];
}

export function filterSidebarItems(groups: readonly NavGroup[], hasAnyPermission: PermissionCheck): NavGroup[] {
  return groups.flatMap((group) => {
    const items = group.items.flatMap<NavMainItem>((item) => {
      if (!hasAnyPermission(item.requiredPermissions)) {
        return [];
      }

      if (!item.subItems) {
        return [item];
      }

      const subItems = item.subItems.filter((subItem) => hasAnyPermission(subItem.requiredPermissions));
      if (subItems.length === 0) {
        return [];
      }

      return [{ ...item, subItems }];
    });

    if (items.length === 0) {
      return [];
    }

    return [{ ...group, items }];
  });
}

function collectRoutes(): RouteMatch[] {
  const routes: RouteMatch[] = [];

  for (const group of sidebarItems) {
    for (const item of group.items) {
      if (item.subItems) {
        for (const subItem of item.subItems) {
          routes.push({ url: subItem.url, requiredPermissions: subItem.requiredPermissions });
        }
      } else {
        routes.push({ url: item.url, requiredPermissions: item.requiredPermissions });
      }
    }
  }

  return routes;
}

const routeMatches = collectRoutes();

function isPathMatch(pathname: string, url: string): boolean {
  return pathname === url || pathname.startsWith(`${url}/`);
}

export function findRoutePermissions(pathname: string): readonly string[] | undefined {
  let bestMatch: RouteMatch | undefined;

  for (const route of routeMatches) {
    if (!isPathMatch(pathname, route.url)) {
      continue;
    }
    if (!bestMatch || route.url.length > bestMatch.url.length) {
      bestMatch = route;
    }
  }

  return bestMatch?.requiredPermissions;
}
