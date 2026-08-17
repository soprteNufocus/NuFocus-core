<#assign totalUSD = 0>
<#assign totalPEN = 0>
<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Bottom"/>
   <Borders/>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
   <Interior/>
   <NumberFormat/>
   <Protection/>
  </Style>
  <Style ss:ID="s77">
   <Alignment ss:Horizontal="Center" ss:Vertical="Bottom"/>
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="7" ss:Bold="1"/>
   <Interior ss:Color="#D0D0D0" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="s82">
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
   <Interior/>
  </Style>
  <Style ss:ID="s85">
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="11" ss:Color="#000000" ss:Bold="1"/>
   <Interior/>
  </Style>
  <Style ss:ID="s89">
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="8" ss:Color="#000000"/>
   <Interior/>
  </Style>
  <Style ss:ID="s93">
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
  </Style>
  <Style ss:ID="s94">
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="11" ss:Color="#000000" ss:Underline="Single"/>
   <Interior/>
  </Style>
  <Style ss:ID="s102">
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="8" ss:Color="#000000"/>
   <Interior/>
   <NumberFormat ss:Format="Short Date"/>
  </Style>
  <Style ss:ID="s63">
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
   <Interior/>
  </Style>
  <Style ss:ID="s76">
   <Alignment ss:Horizontal="Center" ss:Vertical="Bottom"/>
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="7"/>
   <Interior/>
  </Style>
  <Style ss:ID="s70">
   <Alignment ss:Horizontal="Right" ss:Vertical="Bottom"/>
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="7"/>
   <Interior/>
   <NumberFormat ss:Format="Fixed"/>
  </Style>
  <Style ss:ID="s72">
   <Font ss:FontName="Arial" x:Family="Swiss" ss:Size="8" ss:Color="#000000" ss:Bold="1"/>
   <Interior/>
    </Style>
  </Styles>
  <Worksheet ss:Name="Sheet1">
   <Table ss:StyleID="s93">
    <Row ss:Height="15" ss:StyleID="s82">
     <Cell ss:Index="2" ss:StyleID="s85"><Data ss:Type="String">${header.title}</Data></Cell>
    </Row>
    <Row ss:StyleID="s82">
     <Cell ss:Index="4" ss:StyleID="s94"/>
    </Row>
    <Row ss:StyleID="s82">
     <Cell ss:Index="2" ss:StyleID="s89"><Data ss:Type="String">Cliente</Data></Cell>
     <Cell ss:Index="4" ss:StyleID="s89"><Data ss:Type="String">${header.customer}</Data></Cell>
     <Cell ss:Index="6" ss:StyleID="s89"><Data ss:Type="String">Subsidiaria</Data></Cell>
     <Cell ss:StyleID="s89"><Data ss:Type="String">${header.subsidiary}</Data></Cell>
     <Cell ss:Index="9" ss:StyleID="s89"><Data ss:Type="String">Fecha Desde</Data></Cell>
     <Cell ss:StyleID="s102"><Data ss:Type="String">${header.startDate}</Data></Cell>
    </Row>
    <Row ss:StyleID="s82">
     <Cell ss:Index="2" ss:StyleID="s89"><Data ss:Type="String">Cliente Final</Data></Cell>
     <Cell ss:Index="4" ss:StyleID="s89"><Data ss:Type="String">${header.finalCustomer}</Data></Cell>
     <Cell ss:Index="6" ss:StyleID="s89"><Data ss:Type="String">Mostrar Operaciones Abiertas</Data></Cell>
     <Cell ss:StyleID="s89"><Data ss:Type="String">${header.showOpenTrades}</Data></Cell>
     <Cell ss:Index="9" ss:StyleID="s89"><Data ss:Type="String">Fecha EECC</Data></Cell>
     <Cell ss:StyleID="s102"><Data ss:Type="String">${header.statementDate}</Data></Cell>
    </Row>
    <Row ss:StyleID="s82"/>
    <#if body.penCurrencyData?size != 0>
    <Row ss:StyleID="s82">
     <#list body.columns as column>
     <Cell ss:StyleID="s77"><Data ss:Type="String">${column}</Data></Cell>
     </#list>
    </Row>
     <#list body.penCurrencyData as row>
    <Row ss:StyleID="s63">
     <#list row as indexValue>
      <#if indexValue_has_next>
     <Cell ss:StyleID="s76"><Data ss:Type="String">${indexValue}</Data></Cell>
      <#else>
       <#assign totalPEN = totalPEN + indexValue?number>
     <Cell ss:StyleID="s70"><Data ss:Type="Number">${indexValue}</Data></Cell>
      </#if>
     </#list>
    </Row>
     </#list>
     <#assign totalIndex = body.columns?size - 1>
    <Row ss:StyleID="s63">
     <Cell ss:Index="${totalIndex}" ss:StyleID="s72"><Data ss:Type="String">Total</Data></Cell>
     <Cell ss:StyleID="s70"><Data ss:Type="Number">${totalPEN}</Data></Cell>
    </Row>
    </#if>
      <Row ss:StyleID="s82"/>
      <#if body.usdCurrencyData?size != 0>
      <Row ss:StyleID="s82">
          <#list body.columns as column>
       <Cell ss:StyleID="s77"><Data ss:Type="String">${column}</Data></Cell>
          </#list>
      </Row>
          <#list body.usdCurrencyData as row>
      <Row ss:StyleID="s63">
           <#list row as indexValue>
            <#if indexValue_has_next>
       <Cell ss:StyleID="s76"><Data ss:Type="String">${indexValue}</Data></Cell>
            <#else>
             <#assign totalUSD = totalUSD + indexValue?number>
       <Cell ss:StyleID="s70"><Data ss:Type="Number">${indexValue}</Data></Cell>
            </#if>
           </#list>
      </Row>
       </#list>
        <#assign totalIndex = body.columns?size - 1>
      <Row ss:StyleID="s63">
       <Cell ss:Index="${totalIndex}" ss:StyleID="s72"><Data ss:Type="String">Total</Data></Cell>
       <Cell ss:StyleID="s70"><Data ss:Type="Number">${totalUSD}</Data></Cell>
      </Row>
      </#if>
    </Table>
  </Worksheet>
</Workbook>