(function (root) {
    "use strict";
    root.SudokuStorage = root.AndisStorage.create({ key: () => root.SudokuSettings.storageKey });
})(window);
