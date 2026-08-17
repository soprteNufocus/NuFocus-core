/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */


define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format", "./ns_library_closeyear_journal_all"],
    function (search, record, email, runtime, log, file, task, config, format, libjournal) {
        function execute(context) {
            //libjournal.execute();
            //libjournal.crearJournal(20, '19-07-2023', '100', '150', 'Testing');
            //libjournal.crearJournal(idSubsidiaria, fecha, 144, memo, idMoneda, matrix);
            var matrix = [
                [
                    "2606", 
                    "60111 PE-Compras - L2 : PE-Mercaderias 601-L3 : PE-Mercaderias manufacturadas 6011-L4 : PE-Mercaderias manufacturadas 6011-L5", 
                    0, 
                    10000, 
                    "Cancelación - (80) Margen Comercial", 
                    "4", 
                    "1", 
                    "2"
                ], 
                [
                    "2745", 
                    "60131 PE-Compras - L2 : PE-Mercaderias 601-L3 : PE-Mercaderias agropecuarias y piscicolas 6013-L4 : PE-Mercaderias agropecuarias y piscicolas 6013-L5", 
                    10000, 
                    0, 
                    "Cancelación - (80) Margen Comercial", 
                    "4", 
                    "1", 
                    "2"
                ],
                 /*["2362", "61151 PE-Variacion de existencias - L2 : PE-Mercaderias 611-L3 : PE-Otras mercaderias 6115-L4 : PE-Otras mercaderias 6115-L5", 59442.75, 0, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2568", "69111 PE-Costo de ventas - L2 : PE-Mercaderias 691-L3 : PE-Mercaderias manufacturadas 6911-L4 : PE-Terceros 6911-L5", 1149241, 0, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2570", "69121 PE-Costo de ventas - L2 : PE-Mercaderias 691-L3 : PE-Mercaderias de extraccion 6912-L4 : PE-Terceros 6912-L5", 0, 1231.49, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2576", "69151 PE-Costo de ventas - L2 : PE-Mercaderias 691-L3 : PE-Otras mercaderias 6915-L4 : PE-Terceros 6915-L5", 77612.37, 0, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2328", "60181 PE-Compras - L2 : PE-Mercaderias 601-L3 : PE-Otras mercaderias 6018-L4 : PE-Otras mercaderias 6018-L5", 1178693.89, 0, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2338", "60911 PE-Compras - L2 : PE-Costos vinculados con las compras-L3 : PE-Costos vinculados con las compras de mercaderias-L4 : PE-Transporte 6091-L5", 0, 65267.75, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2339", "60912 PE-Compras - L2 : PE-Costos vinculados con las compras-L3 : PE-Costos vinculados con las compras de mercaderias-L4 : PE-Seguros 6091-L5", 0, 893565.66, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2340", "60913 PE-Compras - L2 : PE-Costos vinculados con las compras-L3 : PE-Costos vinculados con las compras de mercaderias-L4 : PE-Derechos aduaneros 6091-L5", 0, 4506.09, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2606", "70111 PE-Ventas - L2 : PE-Mercaderias 701-L3 : PE-Mercaderias manufacturadas 7011-L4 : PE-Terceros 7011-L5", 0, 192, "Cancelación - (80) Margen Comercial", "4", "1", "2"], ["2745", "80111 PE-Margen comercial - L2 : PE-Margen comercial-L3 : PE-Margen comercial-L4 : PE-Margen comercial-L5", 0, 1493682.0199999993, "Cancelación - (80) Margen Comercial", "4", "1", "2"]*/
                ];
            var id = libjournal.crearJournal(2, '31/12/2022', 204, 'Cancelación - (80) Margen Comercial', 1, matrix);

            log.debug('Journal Id:', id);
        }
        return {
            execute: execute
        };
    })