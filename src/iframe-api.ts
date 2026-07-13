import { Events } from "./events";

// ─── 消息类型常量 ─────────────────────────────────────────────────────────

const IS_SCENE_DIRTY = "supersplat:is-scene-dirty";
const GET_SCENE_INFO = "supersplat:get-scene-info";
const SET_CAMERA = "supersplat:set-camera";
const RESET_VIEW = "supersplat:reset-view";
const SELECT_ALL = "supersplat:select-all";
const DESELECT_ALL = "supersplat:deselect-all";
const DELETE_SELECTED = "supersplat:delete-selected";
const UNDO = "supersplat:undo";
const REDO = "supersplat:redo";
const SET_TOOL = "supersplat:set-tool";
const EXPORT_DATA = "supersplat:export-data";
const LOAD_MODEL = "supersplat:load-model";
const EXPORT_SELECTED = "supersplat:export-selected";

// 事件推送（SuperSplat → 父窗口）
const EVENT_SCENE_CHANGED = "supersplat:scene-changed";
const EVENT_SELECTION_CHANGED = "supersplat:selection-changed";
const EVENT_CAMERA_CHANGED = "supersplat:camera-changed";
const EVENT_SCENE_LOADED = "supersplat:scene-loaded";
const EVENT_ERROR = "supersplat:error";

// ─── 类型定义 ─────────────────────────────────────────────────────────────

interface MessageBase {
  type: string;
  id?: string; // 可选的消息ID，用于请求-响应配对
}

interface SceneDirtyQuery extends MessageBase {
  type: typeof IS_SCENE_DIRTY;
}

interface SceneDirtyResponse extends MessageBase {
  type: typeof IS_SCENE_DIRTY;
  result: boolean;
}

interface GetSceneInfoQuery extends MessageBase {
  type: typeof GET_SCENE_INFO;
}

interface GetSceneInfoResponse extends MessageBase {
  type: typeof GET_SCENE_INFO;
  result: {
    splatCount: number;
    totalGaussians: number;
    selectedCount: number;
    camera: {
      position: { x: number; y: number; z: number };
      azim: number;
      elev: number;
      distance: number;
    } | null;
  };
}

interface SetCameraCommand extends MessageBase {
  type: typeof SET_CAMERA;
  params: {
    position?: { x: number; y: number; z: number };
    focalPoint?: { x: number; y: number; z: number };
    azim?: number;
    elev?: number;
    distance?: number;
    fov?: number;
  };
}

interface ResetViewCommand extends MessageBase {
  type: typeof RESET_VIEW;
}

interface SelectAllCommand extends MessageBase {
  type: typeof SELECT_ALL;
}

interface DeselectAllCommand extends MessageBase {
  type: typeof DESELECT_ALL;
}

interface DeleteSelectedCommand extends MessageBase {
  type: typeof DELETE_SELECTED;
}

interface UndoCommand extends MessageBase {
  type: typeof UNDO;
}

interface RedoCommand extends MessageBase {
  type: typeof REDO;
}

interface SetToolCommand extends MessageBase {
  type: typeof SET_TOOL;
  tool: string;
}

interface ExportDataCommand extends MessageBase {
  type: typeof EXPORT_DATA;
}

interface LoadModelCommand extends MessageBase {
  type: typeof LOAD_MODEL;
  url: string;
  filename?: string;
}

interface ExportSelectedCommand extends MessageBase {
  type: typeof EXPORT_SELECTED;
}

type IncomingMessage =
  | SceneDirtyQuery
  | GetSceneInfoQuery
  | SetCameraCommand
  | ResetViewCommand
  | SelectAllCommand
  | DeselectAllCommand
  | DeleteSelectedCommand
  | UndoCommand
  | RedoCommand
  | SetToolCommand
  | ExportDataCommand
  | LoadModelCommand
  | ExportSelectedCommand;

// ─── 事件数据 ─────────────────────────────────────────────────────────────

interface SceneChangedEvent {
  type: typeof EVENT_SCENE_CHANGED;
  data: { dirty: boolean };
}

interface SelectionChangedEvent {
  type: typeof EVENT_SELECTION_CHANGED;
  data: {
    name: string | null;
    splatCount: number;
    selectedCount: number;
  };
}

interface CameraChangedEvent {
  type: typeof EVENT_CAMERA_CHANGED;
  data: {
    position: { x: number; y: number; z: number };
    focalPoint: { x: number; y: number; z: number } | null;
    azim: number;
    elev: number;
    distance: number;
  };
}

interface SceneLoadedEvent {
  type: typeof EVENT_SCENE_LOADED;
  data: {
    name: string;
    splatCount: number;
    totalGaussians: number;
  };
}

interface ErrorEvent {
  type: typeof EVENT_ERROR;
  data: { message: string };
}

type OutgoingEvent =
  | SceneChangedEvent
  | SelectionChangedEvent
  | CameraChangedEvent
  | SceneLoadedEvent
  | ErrorEvent;

// ─── 类型守卫 ─────────────────────────────────────────────────────────────

const isSceneDirtyQuery = (data: any): data is SceneDirtyQuery =>
  data && typeof data === "object" && data.type === IS_SCENE_DIRTY;

const isGetSceneInfoQuery = (data: any): data is GetSceneInfoQuery =>
  data && typeof data === "object" && data.type === GET_SCENE_INFO;

const isSetCameraCommand = (data: any): data is SetCameraCommand =>
  data && typeof data === "object" && data.type === SET_CAMERA;

const isResetViewCommand = (data: any): data is ResetViewCommand =>
  data && typeof data === "object" && data.type === RESET_VIEW;

const isSelectAllCommand = (data: any): data is SelectAllCommand =>
  data && typeof data === "object" && data.type === SELECT_ALL;

const isDeselectAllCommand = (data: any): data is DeselectAllCommand =>
  data && typeof data === "object" && data.type === DESELECT_ALL;

const isDeleteSelectedCommand = (data: any): data is DeleteSelectedCommand =>
  data && typeof data === "object" && data.type === DELETE_SELECTED;

const isUndoCommand = (data: any): data is UndoCommand =>
  data && typeof data === "object" && data.type === UNDO;

const isRedoCommand = (data: any): data is RedoCommand =>
  data && typeof data === "object" && data.type === REDO;

const isSetToolCommand = (data: any): data is SetToolCommand =>
  data && typeof data === "object" && data.type === SET_TOOL;

const isExportDataCommand = (data: any): data is ExportDataCommand =>
  data && typeof data === "object" && data.type === EXPORT_DATA;

const isLoadModelCommand = (data: any): data is LoadModelCommand =>
  data && typeof data === "object" && data.type === LOAD_MODEL;

const isExportSelectedCommand = (data: any): data is ExportSelectedCommand =>
  data && typeof data === "object" && data.type === EXPORT_SELECTED;

// ─── 注册 iframe API ────────────────────────────────────────────────────

const registerIframeApi = (events: Events) => {
  let parentOrigin: string | null = null;

  // 发送事件到父窗口
  const postToParent = (event: OutgoingEvent) => {
    if (parentOrigin && window.parent !== window) {
      try {
        window.parent.postMessage(event, parentOrigin);
      } catch (e) {
        // 静默忽略跨域错误
      }
    }
  };

  // 监听来自父窗口的消息
  window.addEventListener("message", async (event: MessageEvent) => {
    const source = event.source as Window | null;
    if (!source) return;

    // 记录父窗口来源（用于后续回复）
    if (!parentOrigin && source !== window) {
      parentOrigin = event.origin;
    }

    const data = event.data as IncomingMessage;

    try {
      // 场景脏状态查询
      if (isSceneDirtyQuery(data)) {
        const response: SceneDirtyResponse = {
          type: IS_SCENE_DIRTY,
          result: events.invoke("scene.dirty") as boolean,
        };
        source.postMessage(response, event.origin);
        return;
      }

      // 场景信息查询
      if (isGetSceneInfoQuery(data)) {
        const splats = events.invoke("scene.allSplats") as any[];
        const cam = (events.invoke("scene") as any)?.camera;
        const response: GetSceneInfoResponse = {
          type: GET_SCENE_INFO,
          result: {
            splatCount: splats?.length || 0,
            totalGaussians:
              splats?.reduce(
                (sum: number, s: any) => sum + (s.numSplats || 0),
                0,
              ) || 0,
            selectedCount:
              splats?.reduce(
                (sum: number, s: any) => sum + (s.numSelected || 0),
                0,
              ) || 0,
            camera: cam?.mainCamera
              ? {
                  position: {
                    x: cam.mainCamera.getPosition().x,
                    y: cam.mainCamera.getPosition().y,
                    z: cam.mainCamera.getPosition().z,
                  },
                  azim: cam.controller?.azim || 0,
                  elev: cam.controller?.elev || 0,
                  distance: cam.distanceTween?.value?.distance || 0,
                }
              : null,
          },
        };
        source.postMessage(response, event.origin);
        return;
      }

      // 设置相机
      if (isSetCameraCommand(data)) {
        const scene = events.invoke("scene") as any;
        const cam = scene?.camera;
        if (cam) {
          if (data.params.position) {
            cam.mainCamera.setPosition(
              data.params.position.x,
              data.params.position.y,
              data.params.position.z,
            );
          }
          if (data.params.focalPoint) {
            cam.focalPointTween.target.x = data.params.focalPoint.x;
            cam.focalPointTween.target.y = data.params.focalPoint.y;
            cam.focalPointTween.target.z = data.params.focalPoint.z;
          }
          if (data.params.azim !== undefined) {
            cam.azimElevTween.target.azim = data.params.azim;
          }
          if (data.params.elev !== undefined) {
            cam.azimElevTween.target.elev = data.params.elev;
          }
          if (data.params.distance !== undefined) {
            cam.distanceTween.target.distance = data.params.distance;
          }
          if (data.params.fov !== undefined) {
            cam.mainCamera.camera.fov = data.params.fov;
          }
        }
        return;
      }

      // 重置视角
      if (isResetViewCommand(data)) {
        events.fire("camera.reset");
        return;
      }

      // 全选
      if (isSelectAllCommand(data)) {
        events.fire("select.all");
        return;
      }

      // 取消选择
      if (isDeselectAllCommand(data)) {
        events.fire("select.none");
        return;
      }

      // 删除选中
      if (isDeleteSelectedCommand(data)) {
        events.fire("select.delete");
        return;
      }

      // 撤销
      if (isUndoCommand(data)) {
        events.fire("edit.undo");
        return;
      }

      // 重做
      if (isRedoCommand(data)) {
        events.fire("edit.redo");
        return;
      }

      // 切换工具
      if (isSetToolCommand(data)) {
        const toolManager = events.invoke("toolManager") as any;
        if (toolManager && data.tool) {
          toolManager.activate(data.tool);
        }
        return;
      }

      // 导出数据
      if (isExportDataCommand(data)) {
        const splats = events.invoke("scene.allSplats") as any[];
        const exportData =
          splats?.map((s: any) => ({
            name: s.name || s.filename || "unnamed",
            numSplats: s.numSplats || 0,
            numSelected: s.numSelected || 0,
            numDeleted: s.numDeleted || 0,
            visible: s.visible,
          })) || [];
        source.postMessage(
          {
            type: EXPORT_DATA,
            result: exportData,
          },
          event.origin,
        );
        return;
      }

      // 导出选中部分
      if (isExportSelectedCommand(data)) {
        events.invoke("scene.export", "ply");
        return;
      }

      // 强制导出 PLY（绕过 exportPopup，由宿主应用调用）
      // 用于嵌入式场景：宿主应用需要保存编辑后的 PLY，
      // 但 SuperSplat 的 exportPopup 在隐藏 UI 模式下无法交互
      if ((data as any)?.type === "supersplat:force-export-ply") {
        try {
          const splats = events.invoke("scene.allSplats") as any[];
          if (!splats || splats.length === 0) {
            source.postMessage(
              {
                type: "supersplat:save-scene-result",
                ok: false,
                path: "",
                error: "No gaussian data in scene",
              },
              event.origin,
            );
            return;
          }

          const filename = (data as any).filename || "scene.ply";
          const options = {
            filename,
            splatIdx: "all",
            serializeSettings: { maxSHBands: 3 },
            compressedPly: false,
          };

          // 直接调用 scene.write，绕过 scene.export 中的 exportPopup
          // scene.write → MemoryFileSystem → BrowserDownloadWriter
          // → triggerDownload → createObjectURL → 被宿主 JS 拦截器捕获
          await events.invoke("scene.write", "ply", options);

          // 注意：不需要在这里发 save-scene-result，
          // 因为数据会通过 createObjectURL 拦截器 → HTTP POST → Python 回调
        } catch (err: any) {
          source.postMessage(
            {
              type: "supersplat:save-scene-result",
              ok: false,
              path: "",
              error: `Export failed: ${err.message}`,
            },
            event.origin,
          );
        }
        return;
      }

      // 加载模型
      if (isLoadModelCommand(data)) {
        const filename = data.filename || data.url.split("/").pop() || "model";
        events
          .invoke("import", [
            {
              filename,
              url: decodeURIComponent(data.url),
            },
          ])
          .then(() => {
            source.postMessage(
              {
                type: EVENT_SCENE_LOADED,
                data: { name: filename, splatCount: 0, totalGaussians: 0 },
              },
              event.origin,
            );
          })
          .catch((err: any) => {
            source.postMessage(
              {
                type: EVENT_ERROR,
                data: { message: `Failed to load model: ${err.message}` },
              },
              event.origin,
            );
          });
        return;
      }
    } catch (e) {
      console.warn("[IframeAPI] Error handling message:", e);
      source.postMessage(
        {
          type: EVENT_ERROR,
          data: { message: `Internal error: ${e.message}` },
        },
        event.origin,
      );
    }
  });

  // ─── 订阅 SuperSplat 内部事件并转发到父窗口 ──────────────────────

  // 选择变化
  events.on("selection.changed", (current: any, _previous: any) => {
    postToParent({
      type: EVENT_SELECTION_CHANGED,
      data: {
        name: current?.name || current?.filename || null,
        splatCount: current?.numSplats || 0,
        selectedCount: current?.numSelected || 0,
      },
    });
  });

  // 场景脏状态变化（批量，通过 update 周期）
  let lastDirtyState: boolean | null = null;
  events.on("update", () => {
    const dirty = !!events.invoke("scene.dirty");
    if (dirty !== lastDirtyState) {
      lastDirtyState = dirty;
      postToParent({
        type: EVENT_SCENE_CHANGED,
        data: { dirty },
      });
    }
  });

  // 场景元素添加（加载完成）
  events.on("scene.elementAdded", (element: any) => {
    if (element.type === "splat") {
      postToParent({
        type: EVENT_SCENE_LOADED,
        data: {
          name: element.name || element.filename || "unnamed",
          splatCount: element.numSplats || 0,
          totalGaussians: element.numSplats || 0,
        },
      });
    }
  });

  // 场景清除
  events.on("scene.clear", () => {
    postToParent({
      type: EVENT_SCENE_CHANGED,
      data: { dirty: false },
    });
  });

  console.log("[IframeAPI] 注册完成");
};

export { registerIframeApi };
